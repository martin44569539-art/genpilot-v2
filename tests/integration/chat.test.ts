import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  AiProviderRegistry,
  aiError,
  aiSuccess,
  type AiCompletion,
  type AiCompletionRequest,
  type AiProvider,
  type AiProviderId,
  type AiStreamEvent,
} from "@genpilot/ai-engine";
import {
  addWorkspaceMember,
  createApplication,
  createProject,
  createWorkspace,
  listMessages,
} from "@genpilot/database";
import {
  type ContextAttachment,
  createConversation,
  createAssistantDraft,
  deleteConversation,
  editMessage,
  getConversationDetails,
  listConversations,
  recoverInterruptedMessages,
  renameConversation,
  runChatTurn,
  setConversationStatus,
  updateConversationLinks,
  type ChatResult,
} from "@genpilot/chat";
import { createTestDatabase, type TestDatabase } from "../helpers/database";

const OWNER = "11111111-1111-4111-8111-111111111111";
const EDITOR = "22222222-2222-4222-8222-222222222222";
const VIEWER = "33333333-3333-4333-8333-333333333333";

let db: TestDatabase;
let workspaceId = "";
let projectId = "";
let applicationId = "";

type RecordingProvider = AiProvider & { requests: AiCompletionRequest[] };

function completion(text: string, provider: AiProviderId, model: string): AiCompletion {
  return {
    provider,
    model,
    content: text,
    usage: { promptTokens: 3, completionTokens: 2, totalTokens: 5 },
    finishReason: "stop",
    latencyMs: 1,
    createdAt: new Date().toISOString(),
  };
}

function fakeProvider(
  id: AiProviderId,
  model: string,
  chunks: readonly string[],
): RecordingProvider {
  const requests: AiCompletionRequest[] = [];
  return {
    id,
    name: id,
    config: {},
    requests,
    isConfigured: () => true,
    status: () => "configured",
    defaultModel: () => model,
    listModels: () => [],
    testConnection: async () => aiSuccess({ ok: true, latencyMs: 0 }),
    complete: async (request) => {
      requests.push(request);
      return aiSuccess(completion(chunks.join(""), id, model));
    },
    stream: async function* (request) {
      requests.push(request);
      for (const chunk of chunks) yield { type: "delta", text: chunk };
      yield { type: "done", completion: completion(chunks.join(""), id, model) };
    },
  };
}

function errorProvider(id: AiProviderId, model: string): RecordingProvider {
  const requests: AiCompletionRequest[] = [];
  return {
    id,
    name: id,
    config: {},
    requests,
    isConfigured: () => true,
    status: () => "configured",
    defaultModel: () => model,
    listModels: () => [],
    testConnection: async () => aiSuccess({ ok: true, latencyMs: 0 }),
    complete: async (request) => {
      requests.push(request);
      return { ok: false, error: aiError("rate_limited", "slow down", { retryable: true }) };
    },
    stream: async function* (request) {
      requests.push(request);
      yield { type: "error", error: aiError("rate_limited", "slow down", { retryable: true }) };
    },
  };
}

function cancellableProvider(id: AiProviderId, model: string): RecordingProvider {
  const requests: AiCompletionRequest[] = [];
  return {
    id,
    name: id,
    config: {},
    requests,
    isConfigured: () => true,
    status: () => "configured",
    defaultModel: () => model,
    listModels: () => [],
    testConnection: async () => aiSuccess({ ok: true, latencyMs: 0 }),
    complete: async (request) => {
      requests.push(request);
      return aiSuccess(completion("Parcial", id, model));
    },
    stream: async function* (request): AsyncGenerator<AiStreamEvent> {
      requests.push(request);
      yield { type: "delta", text: "Parcial" };
      await new Promise<void>((resolve) => {
        if (request.signal?.aborted) resolve();
        else request.signal?.addEventListener("abort", () => resolve(), { once: true });
      });
      yield { type: "error", error: aiError("aborted", "aborted", { retryable: false }) };
    },
  };
}

function expectOk<T>(result: ChatResult<T>): T {
  if (!result.ok) throw new Error(`Expected ok, got ${result.error.code}: ${result.error.message}`);
  return result.data;
}

async function addUser(id: string, email: string): Promise<void> {
  await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [
    id,
    email,
    JSON.stringify({ display_name: email.split("@")[0] }),
  ]);
}

beforeAll(async () => {
  db = await createTestDatabase();
  await addUser(OWNER, "owner@chat.test");
  await addUser(EDITOR, "editor@chat.test");
  await addUser(VIEWER, "viewer@chat.test");

  await db.asUser(OWNER);
  const workspace = await createWorkspace(db.client, {
    name: "Chat workspace",
    slug: "chat-workspace",
    createdBy: OWNER,
  });
  if (!workspace.ok) throw new Error("workspace setup failed");
  workspaceId = workspace.data.id;
  await addWorkspaceMember(db.client, { workspaceId, userId: EDITOR, role: "editor" });
  await addWorkspaceMember(db.client, { workspaceId, userId: VIEWER, role: "viewer" });

  const project = await createProject(db.client, {
    workspaceId,
    name: "Chat project",
    slug: "chat-project",
    description: "Contexto del proyecto",
    createdBy: OWNER,
  });
  if (!project.ok) throw new Error("project setup failed");
  projectId = project.data.id;

  const application = await createApplication(db.client, {
    projectId,
    name: "Chat app",
    slug: "chat-app",
    framework: "next",
    createdBy: OWNER,
  });
  if (!application.ok) throw new Error("application setup failed");
  applicationId = application.data.id;
});

afterAll(async () => {
  await db.close();
});

describe("chat conversations", () => {
  it("creates, lists, renames, archives, restores, links and deletes", async () => {
    await db.asUser(OWNER);
    const created = expectOk(
      await createConversation(db.client, {
        workspaceId,
        createdBy: OWNER,
        projectId,
        applicationId,
      }),
    );
    expect(created.status).toBe("active");
    expect(created.projectId).toBe(projectId);

    const renamed = expectOk(await renameConversation(db.client, created.id, "Análisis inicial"));
    expect(renamed.title).toBe("Análisis inicial");

    const active = expectOk(await listConversations(db.client, workspaceId, "active"));
    expect(active.map((item) => item.id)).toContain(created.id);

    const archived = expectOk(await setConversationStatus(db.client, created.id, "archived"));
    expect(archived.status).toBe("archived");
    expect(archived.archivedAt).not.toBeNull();
    const activeAfter = expectOk(await listConversations(db.client, workspaceId, "active"));
    expect(activeAfter.map((item) => item.id)).not.toContain(created.id);
    const all = expectOk(await listConversations(db.client, workspaceId, "all"));
    expect(all.map((item) => item.id)).toContain(created.id);

    const restored = expectOk(await setConversationStatus(db.client, created.id, "active"));
    expect(restored.status).toBe("active");
    expect(restored.archivedAt).toBeNull();

    const unlinked = expectOk(
      await updateConversationLinks(db.client, created.id, {
        projectId: null,
        applicationId: null,
      }),
    );
    expect(unlinked.projectId).toBeNull();
    expect(unlinked.applicationId).toBeNull();

    expect(expectOk(await deleteConversation(db.client, created.id))).toBe(true);
    const afterDelete = await getConversationDetails(db.client, created.id);
    expect(afterDelete.ok).toBe(false);
  });

  it("isolates conversations under row-level security", async () => {
    await db.asUser(OWNER);
    const created = expectOk(
      await createConversation(db.client, { workspaceId, createdBy: OWNER, title: "Privada" }),
    );

    await db.asUser(VIEWER);
    const viewerCreate = await createConversation(db.client, {
      workspaceId,
      createdBy: VIEWER,
      title: "No permitida",
    });
    expect(viewerCreate.ok).toBe(false);
    if (!viewerCreate.ok) expect(viewerCreate.error.code).toBe("forbidden");
    // A viewer can read.
    expect(expectOk(await listConversations(db.client, workspaceId, "all")).length).toBeGreaterThan(
      0,
    );

    await db.asUser(EDITOR);
    const editorCreate = await createConversation(db.client, {
      workspaceId,
      createdBy: EDITOR,
      title: "Del editor",
    });
    expect(editorCreate.ok).toBe(true);
    expect(expectOk(await getConversationDetails(db.client, created.id)).conversation.id).toBe(
      created.id,
    );
  });
});

describe("chat turns, streaming, provider switch and recovery", () => {
  it("persists context across sessions", async () => {
    await db.asUser(OWNER);
    const conversation = expectOk(
      await createConversation(db.client, {
        workspaceId,
        createdBy: OWNER,
        projectId,
        applicationId,
      }),
    );

    const provider = fakeProvider("openrouter", "openrouter-model", ["Hola", "!"]);
    const first = expectOk(
      await runChatTurn({
        client: db.client,
        conversationId: conversation.id,
        workspaceId,
        userId: OWNER,
        content: "Hola",
        requestId: "req-1",
        mode: "coding",
        provider: "openrouter",
        model: "openrouter-model",
        registry: new AiProviderRegistry([provider]),
      }),
    );
    expect(first.assistantMessage?.status).toBe("completed");
    expect(first.assistantMessage?.content).toBe("Hola!");
    expect(first.assistantMessage?.metadata.provider).toBe("openrouter");
    expect(first.assistantMessage?.metadata.mode).toBe("coding");
    expect(first.userMessage.content).toBe("Hola");
    expect(provider.requests).toHaveLength(1);
    // The first turn auto-titles a default conversation.
    expect(first.conversation.title).toBe("Hola");

    // A new session reloads the conversation with its context.
    await db.asUser(OWNER);
    const reloaded = expectOk(await getConversationDetails(db.client, conversation.id));
    expect(reloaded.messages.map((message) => message.role)).toEqual(["user", "assistant"]);
    expect(reloaded.messages[1]?.content).toBe("Hola!");
  });

  it("persists attachment metadata on the user message", async () => {
    await db.asUser(OWNER);
    const conversation = expectOk(
      await createConversation(db.client, {
        workspaceId,
        createdBy: OWNER,
        title: "Adjuntos",
      }),
    );

    const provider = fakeProvider("openrouter", "openrouter-model", ["Ok"]);
    const attachments: readonly ContextAttachment[] = [
      {
        kind: "document",
        name: "brief.pdf",
        mimeType: "application/pdf",
        text: "Contenido extraído",
        storagePath: "ws/conv/brief.pdf",
      },
    ];
    const turn = expectOk(
      await runChatTurn({
        client: db.client,
        conversationId: conversation.id,
        workspaceId,
        userId: OWNER,
        content: "Revisa el archivo",
        requestId: "req-attachments",
        provider: "openrouter",
        model: "openrouter-model",
        registry: new AiProviderRegistry([provider]),
        attachments,
      }),
    );

    expect(turn.userMessage.metadata.attachments).toEqual([
      {
        kind: "document",
        name: "brief.pdf",
        mimeType: "application/pdf",
        text: "Contenido extraído",
        storagePath: "ws/conv/brief.pdf",
      },
    ]);

    // Survives a reload.
    const reloaded = expectOk(await getConversationDetails(db.client, conversation.id));
    const user = reloaded.messages.find((message) => message.role === "user");
    expect(user?.metadata.attachments).toEqual([
      {
        kind: "document",
        name: "brief.pdf",
        mimeType: "application/pdf",
        text: "Contenido extraído",
        storagePath: "ws/conv/brief.pdf",
      },
    ]);
  });

  it("keeps history when switching provider and model, and dedupes requests", async () => {
    await db.asUser(OWNER);
    const conversation = expectOk(
      await createConversation(db.client, {
        workspaceId,
        createdBy: OWNER,
        projectId,
        applicationId,
        title: "Cambio de proveedor",
      }),
    );
    const openrouter = fakeProvider("openrouter", "openrouter-model", ["Uno"]);
    const groq = fakeProvider("groq", "groq-model", ["Dos"]);

    expectOk(
      await runChatTurn({
        client: db.client,
        conversationId: conversation.id,
        workspaceId,
        userId: OWNER,
        content: "Pregunta uno",
        requestId: "req-switch-1",
        provider: "openrouter",
        model: "openrouter-model",
        registry: new AiProviderRegistry([openrouter, groq]),
      }),
    );

    // Same request id returns the stored message and does not call the model again.
    const duplicate = expectOk(
      await runChatTurn({
        client: db.client,
        conversationId: conversation.id,
        workspaceId,
        userId: OWNER,
        content: "Pregunta uno",
        requestId: "req-switch-1",
        provider: "openrouter",
        model: "openrouter-model",
        registry: new AiProviderRegistry([openrouter, groq]),
      }),
    );
    expect(duplicate.deduplicated).toBe(true);
    expect(openrouter.requests).toHaveLength(1);

    const second = expectOk(
      await runChatTurn({
        client: db.client,
        conversationId: conversation.id,
        workspaceId,
        userId: OWNER,
        content: "Pregunta dos",
        requestId: "req-switch-2",
        provider: "groq",
        model: "groq-model",
        mode: "thinking",
        registry: new AiProviderRegistry([openrouter, groq]),
      }),
    );
    expect(second.assistantMessage?.metadata.provider).toBe("groq");
    expect(second.assistantMessage?.metadata.model).toBe("groq-model");

    // The new provider receives the previous turns plus project context.
    const groqRequest = groq.requests[0];
    expect(groqRequest).toBeDefined();
    const sent = groqRequest?.messages ?? [];
    expect(sent[0]?.role).toBe("system");
    expect(sent[0]?.content).toContain("Chat project");
    expect(sent.some((message) => message.content === "Pregunta uno")).toBe(true);
    expect(sent.some((message) => message.content === "Uno")).toBe(true);
    expect(sent[sent.length - 1]?.content).toBe("Pregunta dos");

    const messages = expectOk(await listMessages(db.client, conversation.id));
    expect(messages.map((message) => message.role)).toEqual([
      "user",
      "assistant",
      "user",
      "assistant",
    ]);
  });

  it("edits user messages and refuses to edit assistant messages", async () => {
    await db.asUser(OWNER);
    const conversation = expectOk(
      await createConversation(db.client, { workspaceId, createdBy: OWNER, title: "Edición" }),
    );
    const provider = fakeProvider("openrouter", "model", ["Respuesta"]);
    const turn = expectOk(
      await runChatTurn({
        client: db.client,
        conversationId: conversation.id,
        workspaceId,
        userId: OWNER,
        content: "Texto original",
        requestId: "req-edit",
        provider: "openrouter",
        model: "model",
        registry: new AiProviderRegistry([provider]),
      }),
    );
    const edited = expectOk(
      await editMessage(db.client, {
        messageId: turn.userMessage.id,
        content: "Texto corregido",
      }),
    );
    expect(edited.content).toBe("Texto corregido");
    expect(edited.editedAt).not.toBeNull();

    const assistantId = turn.assistantMessage?.id ?? "";
    const refused = await editMessage(db.client, { messageId: assistantId, content: "No" });
    expect(refused.ok).toBe(false);
  });

  it("persists partial content as cancelled when the client aborts", async () => {
    await db.asUser(OWNER);
    const conversation = expectOk(
      await createConversation(db.client, { workspaceId, createdBy: OWNER, title: "Cancelar" }),
    );
    const provider = cancellableProvider("openrouter", "model");
    const abort = new AbortController();
    const events: string[] = [];

    const result = expectOk(
      await runChatTurn({
        client: db.client,
        conversationId: conversation.id,
        workspaceId,
        userId: OWNER,
        content: "Larga",
        requestId: "req-cancel",
        provider: "openrouter",
        model: "model",
        signal: abort.signal,
        registry: new AiProviderRegistry([provider]),
        onEvent: (event) => {
          events.push(event.type);
          if (event.type === "delta") abort.abort();
        },
      }),
    );
    expect(events).toContain("delta");
    expect(result.assistantMessage?.status).toBe("cancelled");
    expect(result.assistantMessage?.content).toBe("Parcial");
    expect(result.assistantMessage?.errorCode).toBe("aborted");
  });

  it("persists provider errors and retries the failed answer in place", async () => {
    await db.asUser(OWNER);
    const conversation = expectOk(
      await createConversation(db.client, { workspaceId, createdBy: OWNER, title: "Error" }),
    );
    const failing = errorProvider("openrouter", "model");
    const failedTurn = expectOk(
      await runChatTurn({
        client: db.client,
        conversationId: conversation.id,
        workspaceId,
        userId: OWNER,
        content: "Falla",
        requestId: "req-error",
        provider: "openrouter",
        model: "model",
        registry: new AiProviderRegistry([failing]),
      }),
    );
    expect(failedTurn.error?.code).toBe("rate_limited");
    expect(failedTurn.assistantMessage?.status).toBe("error");
    expect(failedTurn.assistantMessage?.errorCode).toBe("rate_limited");

    const healthy = fakeProvider("groq", "good-model", ["Ahora sí"]);
    const retried = expectOk(
      await runChatTurn({
        client: db.client,
        conversationId: conversation.id,
        workspaceId,
        userId: OWNER,
        content: "",
        requestId: "req-retry",
        provider: "groq",
        model: "good-model",
        retryMessageId: failedTurn.assistantMessage?.id,
        registry: new AiProviderRegistry([healthy]),
      }),
    );
    expect(retried.assistantMessage?.id).toBe(failedTurn.assistantMessage?.id);
    expect(retried.assistantMessage?.status).toBe("completed");
    expect(retried.assistantMessage?.content).toBe("Ahora sí");
    expect(retried.assistantMessage?.metadata.provider).toBe("groq");

    const messages = expectOk(await listMessages(db.client, conversation.id));
    // The retry reuses the user message and the failed assistant row.
    expect(messages).toHaveLength(2);
    expect(messages[0]?.role).toBe("user");
    expect(messages[1]?.role).toBe("assistant");
  });

  it("recovers interrupted messages after a reload", async () => {
    await db.asUser(OWNER);
    const conversation = expectOk(
      await createConversation(db.client, { workspaceId, createdBy: OWNER, title: "Interrupción" }),
    );
    const draft = expectOk(
      await createAssistantDraft(db.client, {
        conversationId: conversation.id,
        requestId: "req-interrupted",
      }),
    );
    expect(draft.status).toBe("pending");

    const recovered = expectOk(await getConversationDetails(db.client, conversation.id));
    expect(recovered.recovered).toBe(1);
    const broken = recovered.messages.find((message) => message.id === draft.id);
    expect(broken?.status).toBe("error");
    expect(broken?.errorCode).toBe("interrupted");

    // A second recovery finds nothing else to fix.
    expect(expectOk(await recoverInterruptedMessages(db.client, conversation.id))).toBe(0);
  });

  it("returns a typed failure when the conversation does not exist", async () => {
    await db.asUser(OWNER);
    const provider = fakeProvider("openrouter", "model", ["x"]);
    const result = await runChatTurn({
      client: db.client,
      conversationId: "99999999-9999-4999-8999-999999999999",
      workspaceId,
      userId: OWNER,
      content: "Hola",
      requestId: "req-missing",
      provider: "openrouter",
      model: "model",
      registry: new AiProviderRegistry([provider]),
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("not_found");
  });
});
