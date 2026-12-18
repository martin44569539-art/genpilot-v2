import {
  appendMessage,
  deleteMessage as deleteMessageRow,
  findMessageByRequestId,
  getMessage,
  listMessages,
  updateMessage,
  type DatabaseClient,
  type JsonObject,
  type Message,
  type MessageStatus,
} from "@genpilot/database";
import { isUuid } from "@genpilot/shared";
import {
  chatFailure,
  databaseResult,
  validationFailure,
  type ChatIssue,
  type ChatResult,
} from "../src/result";

export const MESSAGE_MAX_LENGTH = 100000;
export const REQUEST_ID_MAX_LENGTH = 120;

export function checkRequestId(value: string): ChatIssue | null {
  const text = value.trim();
  if (text.length === 0)
    return { field: "requestId", message: "Falta el identificador de la solicitud." };
  if (text.length > REQUEST_ID_MAX_LENGTH) {
    return { field: "requestId", message: "El identificador de la solicitud es demasiado largo." };
  }
  if (!/^[A-Za-z0-9._:-]+$/.test(text)) {
    return { field: "requestId", message: "El identificador de la solicitud no es válido." };
  }
  return null;
}

export type BeginUserMessageInput = {
  conversationId: string;
  content: string;
  requestId: string;
  createdBy: string;
  metadata?: JsonObject;
};

export type BeginUserMessageResult = {
  message: Message;
  deduplicated: boolean;
};

/**
 * Persists a user message once per request id. A repeated request returns the
 * existing message, so a retry after a dropped connection cannot duplicate it.
 */
export async function beginUserMessage(
  client: DatabaseClient,
  input: BeginUserMessageInput,
): Promise<ChatResult<BeginUserMessageResult>> {
  const issues: ChatIssue[] = [];
  if (!isUuid(input.conversationId)) {
    issues.push({ field: "conversationId", message: "Conversación no válida." });
  }
  if (!isUuid(input.createdBy)) {
    issues.push({ field: "createdBy", message: "Usuario no válido." });
  }
  const content = input.content.trim();
  if (content.length === 0) issues.push({ field: "content", message: "Escribe un mensaje." });
  if (content.length > MESSAGE_MAX_LENGTH) {
    issues.push({ field: "content", message: "El mensaje es demasiado largo." });
  }
  const requestIssue = checkRequestId(input.requestId);
  if (requestIssue) issues.push(requestIssue);
  if (issues.length > 0) return validationFailure(issues);

  const existing = await findMessageByRequestId(client, input.conversationId, input.requestId);
  if (!existing.ok) return databaseResult(existing);
  if (existing.data) return { ok: true, data: { message: existing.data, deduplicated: true } };

  const appended = await appendMessage(client, {
    conversationId: input.conversationId,
    role: "user",
    content,
    status: "completed",
    requestId: input.requestId,
    createdBy: input.createdBy,
    metadata: input.metadata ?? {},
  });
  if (!appended.ok) {
    if (appended.error.code === "conflict") {
      const raced = await findMessageByRequestId(client, input.conversationId, input.requestId);
      if (raced.ok && raced.data) {
        return { ok: true, data: { message: raced.data, deduplicated: true } };
      }
    }
    return databaseResult(appended);
  }
  return { ok: true, data: { message: appended.data, deduplicated: false } };
}

export type CreateAssistantDraftInput = {
  conversationId: string;
  requestId: string;
  metadata?: JsonObject;
};

/** Creates an empty assistant row in `pending` state before streaming starts. */
export async function createAssistantDraft(
  client: DatabaseClient,
  input: CreateAssistantDraftInput,
): Promise<ChatResult<Message>> {
  const assistantRequestId = `${input.requestId}:assistant`;
  const existing = await findMessageByRequestId(client, input.conversationId, assistantRequestId);
  if (!existing.ok) return databaseResult(existing);
  if (existing.data) return { ok: true, data: existing.data };

  const appended = await appendMessage(client, {
    conversationId: input.conversationId,
    role: "assistant",
    content: "",
    status: "pending",
    requestId: assistantRequestId,
    metadata: input.metadata ?? {},
  });
  if (!appended.ok) return databaseResult(appended);
  return { ok: true, data: appended.data };
}

export type FinalizeAssistantInput = {
  messageId: string;
  content: string;
  status: MessageStatus;
  errorCode?: string | null;
  metadata: JsonObject;
};

export async function finalizeAssistantMessage(
  client: DatabaseClient,
  input: FinalizeAssistantInput,
): Promise<ChatResult<Message>> {
  const result = await updateMessage(client, input.messageId, {
    content: input.content,
    status: input.status,
    errorCode: input.errorCode ?? null,
    metadata: input.metadata,
  });
  return databaseResult(result);
}

export type EditMessageInput = {
  messageId: string;
  content: string;
};

/** Only user messages can be edited. The original creation time is kept. */
export async function editMessage(
  client: DatabaseClient,
  input: EditMessageInput,
): Promise<ChatResult<Message>> {
  if (!isUuid(input.messageId)) {
    return validationFailure([{ field: "messageId", message: "Mensaje no válido." }]);
  }
  const content = input.content.trim();
  if (content.length === 0) {
    return validationFailure([{ field: "content", message: "Escribe un mensaje." }]);
  }
  if (content.length > MESSAGE_MAX_LENGTH) {
    return validationFailure([{ field: "content", message: "El mensaje es demasiado largo." }]);
  }

  const current = await getMessage(client, input.messageId);
  if (!current.ok) return databaseResult(current);
  if (!current.data) return chatFailure("not_found");
  if (current.data.role !== "user") {
    return validationFailure([
      { field: "messageId", message: "Solo puedes editar tus propios mensajes." },
    ]);
  }

  const result = await updateMessage(client, input.messageId, {
    content,
    editedAt: new Date().toISOString(),
  });
  return databaseResult(result);
}

export async function deleteMessage(
  client: DatabaseClient,
  messageId: string,
): Promise<ChatResult<boolean>> {
  if (!isUuid(messageId)) {
    return validationFailure([{ field: "messageId", message: "Mensaje no válido." }]);
  }
  const current = await getMessage(client, messageId);
  if (!current.ok) return databaseResult(current);
  if (!current.data) return chatFailure("not_found");
  if (current.data.role !== "user") {
    return validationFailure([
      { field: "messageId", message: "Solo puedes borrar tus propios mensajes." },
    ]);
  }
  return databaseResult(await deleteMessageRow(client, messageId));
}

/**
 * A pending or streaming message found after a reload means the connection or
 * the server stopped mid-answer. Mark it as an error so the user can retry.
 */
export async function recoverInterruptedMessages(
  client: DatabaseClient,
  conversationId: string,
): Promise<ChatResult<number>> {
  const messages = await listMessages(client, conversationId);
  if (!messages.ok) return databaseResult(messages);
  let recovered = 0;
  for (const message of messages.data) {
    if (message.status !== "pending" && message.status !== "streaming") continue;
    const updated = await updateMessage(client, message.id, {
      status: "error",
      errorCode: "interrupted",
    });
    if (!updated.ok) return databaseResult(updated);
    recovered += 1;
  }
  return { ok: true, data: recovered };
}
