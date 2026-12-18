import {
  AI_PROVIDER_IDS,
  AiProviderRegistry,
  selectModel,
  type AiError,
  type AiErrorCode,
  type AiFinishReason,
  type AiProviderId,
  type AiUsage,
} from "@genpilot/ai-engine";
import {
  getApplication,
  getConversation,
  getProject,
  listApplications,
  listMessages,
  updateConversation,
  type Application,
  type Conversation,
  type DatabaseClient,
  type JsonObject,
  type Message,
  type Project,
} from "@genpilot/database";
import { isUuid } from "@genpilot/shared";
import { buildChatContext, type ContextAttachment } from "../context/builder";
import { CHAT_MODE_CONFIG, isChatMode, type ChatMode } from "../context/modes";
import {
  beginUserMessage,
  createAssistantDraft,
  finalizeAssistantMessage,
} from "../messages/chat-messages";
import { streamChatCompletion } from "../provider-adapters/chat-providers";
import {
  chatFailure,
  databaseResult,
  validationFailure,
  type ChatError,
  type ChatIssue,
  type ChatResult,
} from "../src/result";

export type ChatTurnEvent =
  | { type: "user-message"; message: Message; deduplicated: boolean }
  | { type: "assistant-start"; message: Message }
  | { type: "delta"; text: string }
  | { type: "done"; message: Message; conversation: Conversation }
  | {
      type: "error";
      error: ChatError;
      assistantMessage: Message | null;
      conversation: Conversation;
    };

export type RunChatTurnInput = {
  client: DatabaseClient;
  conversationId: string;
  workspaceId: string;
  userId: string;
  content: string;
  requestId: string;
  mode?: ChatMode;
  provider?: AiProviderId;
  model?: string;
  retryMessageId?: string;
  attachments?: readonly ContextAttachment[];
  charBudget?: number;
  signal?: AbortSignal;
  registry?: AiProviderRegistry;
  onEvent?: (event: ChatTurnEvent) => void;
};

export type ChatTurnResult = {
  conversation: Conversation;
  userMessage: Message;
  assistantMessage: Message | null;
  deduplicated: boolean;
  error?: ChatError;
};

function mapAiError(error: AiError): ChatError {
  const messages: Partial<Record<AiErrorCode, string>> = {
    unconfigured:
      "El proveedor de IA no está configurado. Agrega su clave en el servidor e intenta de nuevo.",
    invalid_request: "La solicitud al proveedor de IA no es válida.",
    unauthorized: "El proveedor de IA rechazó la credencial del servidor.",
    forbidden: "El proveedor de IA no permite esta solicitud.",
    not_found: "El modelo seleccionado no existe en el proveedor.",
    rate_limited: "El proveedor de IA alcanzó su límite de uso. Espera e intenta de nuevo.",
    timeout: "El proveedor de IA tardó demasiado. Puedes reintentar.",
    aborted: "La respuesta se canceló.",
    network: "No se pudo conectar con el proveedor de IA. Puedes reintentar.",
    provider_error: "El proveedor de IA devolvió un error. Puedes reintentar.",
    parse_error: "La respuesta del proveedor de IA no se pudo leer.",
    output_limit: "La respuesta supera el límite de salida del modelo.",
    unknown: "No se pudo completar la respuesta.",
  };
  return {
    code: error.code,
    message: messages[error.code] ?? "El proveedor de IA no pudo responder.",
    retryable: error.retryable,
  };
}

function autoTitle(content: string): string {
  const text = content.trim().replace(/\s+/g, " ");
  if (text.length <= 60) return text;
  return `${text.slice(0, 57)}...`;
}

function isDefaultTitle(title: string): boolean {
  return title === "New conversation" || title === "Nueva conversación";
}

function buildAssistantMetadata(input: {
  provider: AiProviderId;
  model: string;
  mode: ChatMode;
  requestId: string;
  usage?: AiUsage;
  finishReason?: AiFinishReason;
  durationMs: number;
}): JsonObject {
  const metadata: JsonObject = {
    provider: input.provider,
    model: input.model,
    mode: input.mode,
    requestId: input.requestId,
    durationMs: input.durationMs,
  };
  if (input.finishReason) metadata.finishReason = input.finishReason;
  if (input.usage) {
    metadata.usage = {
      promptTokens: input.usage.promptTokens,
      completionTokens: input.usage.completionTokens,
      totalTokens: input.usage.totalTokens,
    };
  }
  return metadata;
}

async function loadContextLinks(
  client: DatabaseClient,
  conversation: Conversation,
): Promise<{
  project: Project | null;
  application: Application | null;
  applications: Application[];
}> {
  let project: Project | null = null;
  if (conversation.projectId) {
    const result = await getProject(client, conversation.projectId);
    if (result.ok) project = result.data;
  }
  let application: Application | null = null;
  if (conversation.applicationId) {
    const result = await getApplication(client, conversation.applicationId);
    if (result.ok) application = result.data;
  }
  let applications: Application[] = [];
  if (conversation.projectId) {
    const result = await listApplications(client, conversation.projectId);
    if (result.ok) applications = result.data;
  }
  return { project, application, applications };
}

/**
 * Runs one chat turn: persists the user message, builds bounded context,
 * streams the assistant answer through the AI engine and persists the final
 * message as completed, cancelled or error.
 */
export async function runChatTurn(input: RunChatTurnInput): Promise<ChatResult<ChatTurnResult>> {
  const issues: ChatIssue[] = [];
  if (!isUuid(input.conversationId)) {
    issues.push({ field: "conversationId", message: "Conversación no válida." });
  }
  if (!isUuid(input.workspaceId)) {
    issues.push({ field: "workspaceId", message: "Espacio no válido." });
  }
  if (!isUuid(input.userId)) {
    issues.push({ field: "userId", message: "Usuario no válido." });
  }
  const mode: ChatMode = input.mode ?? "thinking";
  if (!isChatMode(mode)) {
    issues.push({ field: "mode", message: "Modo de chat no válido." });
  }
  if (input.provider && !AI_PROVIDER_IDS.includes(input.provider)) {
    issues.push({ field: "provider", message: "Proveedor no válido." });
  }
  if (input.model !== undefined && input.model.trim().length === 0) {
    issues.push({ field: "model", message: "Modelo no válido." });
  }
  if (issues.length > 0) return validationFailure(issues);

  const conversationResult = await getConversation(input.client, input.conversationId);
  if (!conversationResult.ok) return databaseResult(conversationResult);
  const conversation = conversationResult.data;
  if (!conversation || conversation.workspaceId !== input.workspaceId) {
    return chatFailure("not_found");
  }
  if (conversation.status === "archived") {
    return validationFailure([
      { field: "conversationId", message: "Restaura la conversación antes de continuar." },
    ]);
  }

  const emit = input.onEvent ?? (() => undefined);
  const registry = input.registry ?? new AiProviderRegistry();
  const modeConfig = CHAT_MODE_CONFIG[mode];
  const selection = selectModel({
    task: modeConfig.task,
    provider: input.provider,
    model: input.model,
    configuredProviders: registry.configured().map((provider) => provider.id),
  });

  let userMessage: Message;
  let assistantMessage: Message;
  let history: Message[];
  let requestId: string;

  if (input.retryMessageId) {
    if (!isUuid(input.retryMessageId)) {
      return validationFailure([{ field: "messageId", message: "Mensaje no válido." }]);
    }
    const all = await listMessages(input.client, input.conversationId);
    if (!all.ok) return databaseResult(all);
    const failedIndex = all.data.findIndex((message) => message.id === input.retryMessageId);
    const failed = failedIndex >= 0 ? all.data[failedIndex] : undefined;
    if (!failed) return chatFailure("not_found");
    if (
      failed.role !== "assistant" ||
      (failed.status !== "error" && failed.status !== "cancelled")
    ) {
      return validationFailure([
        { field: "messageId", message: "Solo se reintentan respuestas fallidas." },
      ]);
    }
    const previousMessages = all.data.slice(0, failedIndex);
    const lastUser = [...previousMessages].reverse().find((message) => message.role === "user");
    if (!lastUser) return chatFailure("not_found");
    userMessage = lastUser;
    history = previousMessages;
    requestId = failed.requestId?.replace(/:assistant$/, "") ?? failed.id;

    const reset = await finalizeAssistantMessage(input.client, {
      messageId: failed.id,
      content: "",
      status: "pending",
      errorCode: null,
      metadata: { ...failed.metadata, requestId, retrying: true },
    });
    if (!reset.ok) return reset;
    assistantMessage = reset.data;
    emit({ type: "assistant-start", message: assistantMessage });
  } else {
    const begun = await beginUserMessage(input.client, {
      conversationId: input.conversationId,
      content: input.content,
      requestId: input.requestId,
      createdBy: input.userId,
      metadata: {
        mode,
        provider: selection.provider,
        model: selection.model,
        attachments: (input.attachments ?? []).map((attachment) => ({
          kind: attachment.kind,
          name: attachment.name,
          mimeType: attachment.mimeType ?? null,
          text: attachment.text ?? null,
          storagePath: attachment.storagePath ?? null,
        })),
      },
    });
    if (!begun.ok) return begun;
    userMessage = begun.data.message;
    requestId = input.requestId;
    emit({ type: "user-message", message: userMessage, deduplicated: begun.data.deduplicated });

    if (begun.data.deduplicated) {
      const all = await listMessages(input.client, input.conversationId);
      if (!all.ok) return databaseResult(all);
      const existingAssistant =
        all.data.find((message) => message.requestId === `${requestId}:assistant`) ?? null;
      if (existingAssistant && existingAssistant.status === "completed") {
        emit({ type: "done", message: existingAssistant, conversation });
      }
      return {
        ok: true,
        data: {
          conversation,
          userMessage,
          assistantMessage: existingAssistant,
          deduplicated: true,
        },
      };
    }

    const all = await listMessages(input.client, input.conversationId);
    if (!all.ok) return databaseResult(all);
    history = all.data;

    const draft = await createAssistantDraft(input.client, {
      conversationId: input.conversationId,
      requestId,
      metadata: {
        provider: selection.provider,
        model: selection.model,
        mode,
      },
    });
    if (!draft.ok) return draft;
    assistantMessage = draft.data;
    emit({ type: "assistant-start", message: assistantMessage });
  }

  const storedAttachments = Array.isArray(userMessage.metadata?.attachments)
    ? (userMessage.metadata.attachments as unknown[])
    : [];
  const resolvedAttachments =
    input.attachments && input.attachments.length > 0
      ? input.attachments
      : (storedAttachments
          .map((item): ContextAttachment | null => {
            const record =
              typeof item === "object" && item !== null && !Array.isArray(item)
                ? (item as Record<string, unknown>)
                : null;
            if (!record) return null;
            const name = typeof record.name === "string" ? record.name : "";
            if (!name) return null;
            const kind: ContextAttachment["kind"] =
              record.kind === "image" ? "image" : record.kind === "audio" ? "audio" : "document";
            return {
              kind,
              name,
              mimeType: typeof record.mimeType === "string" ? record.mimeType : undefined,
              text: typeof record.text === "string" ? record.text : undefined,
              storagePath: typeof record.storagePath === "string" ? record.storagePath : undefined,
            };
          })
          .filter(
            (item): item is ContextAttachment => item !== null,
          ) as readonly ContextAttachment[]);

  const links = await loadContextLinks(input.client, conversation);
  const context = buildChatContext({
    conversation,
    project: links.project,
    application: links.application,
    applications: links.applications,
    messages: history.filter((message) => message.id !== assistantMessage.id),
    mode,
    attachments: resolvedAttachments,
    charBudget: input.charBudget,
  });

  let text = "";
  let error: ChatError | null = null;
  let usage: AiUsage | undefined;
  let finishReason: AiFinishReason | undefined;
  const startedAt = Date.now();

  try {
    for await (const event of streamChatCompletion({
      registry,
      provider: selection.provider,
      model: selection.model,
      task: modeConfig.task,
      messages: context.messages,
      temperature: modeConfig.temperature,
      maxTokens: modeConfig.maxTokens,
      signal: input.signal,
    })) {
      if (input.signal?.aborted) {
        error = chatFailure("aborted", "La respuesta se canceló.", { retryable: false }).error;
        break;
      }
      if (event.type === "delta") {
        text += event.text;
        emit({ type: "delta", text: event.text });
      } else if (event.type === "done") {
        if (!text) text = event.completion.content;
        usage = event.completion.usage;
        finishReason = event.completion.finishReason;
      } else if (event.type === "error") {
        error = mapAiError(event.error);
        break;
      }
    }
  } catch {
    error = {
      code: "unknown",
      message: "No se pudo completar la respuesta.",
      retryable: true,
    };
  }

  const aborted = Boolean(input.signal?.aborted) || error?.code === "aborted";
  if (aborted) {
    error = error ?? chatFailure("aborted", "La respuesta se canceló.", { retryable: false }).error;
  }
  const status = aborted ? "cancelled" : error ? "error" : "completed";

  const finalized = await finalizeAssistantMessage(input.client, {
    messageId: assistantMessage.id,
    content: text,
    status,
    errorCode: error?.code ?? null,
    metadata: buildAssistantMetadata({
      provider: selection.provider,
      model: selection.model,
      mode,
      requestId,
      usage,
      finishReason,
      durationMs: Date.now() - startedAt,
    }),
  });
  if (!finalized.ok) return finalized;
  const savedAssistant = finalized.data;

  const nextTitle = isDefaultTitle(conversation.title)
    ? autoTitle(userMessage.content)
    : conversation.title;
  const updated = await updateConversation(input.client, input.conversationId, {
    title: nextTitle,
  });
  let savedConversation = conversation;
  if (updated.ok) {
    savedConversation = updated.data;
  }

  if (error) {
    emit({
      type: "error",
      error,
      assistantMessage: savedAssistant,
      conversation: savedConversation,
    });
    return {
      ok: true,
      data: {
        conversation: savedConversation,
        userMessage,
        assistantMessage: savedAssistant,
        deduplicated: false,
        error,
      },
    };
  }

  emit({ type: "done", message: savedAssistant, conversation: savedConversation });
  return {
    ok: true,
    data: {
      conversation: savedConversation,
      userMessage,
      assistantMessage: savedAssistant,
      deduplicated: false,
    },
  };
}
