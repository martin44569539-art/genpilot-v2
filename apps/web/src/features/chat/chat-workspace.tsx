"use client";

import { Button, EmptyState, Input } from "@genpilot/ui";
import { useEffect, useRef, useState } from "react";
import { PlusIcon, SparkIcon } from "@/components/icons";
import { ChatComposer } from "@/features/chat/chat-composer";
import { ChatMessage } from "@/features/chat/chat-message";
import {
  asRecord,
  toChatConversation,
  toChatError,
  toChatMessage,
  type ChatApplicationOption,
  type ChatConversation,
  type ChatMessage as ChatMessageModel,
  type ChatModeOption,
  type ChatProjectOption,
  type ChatProviderOption,
} from "@/features/chat/chat-types";
import { readSse } from "@/features/chat/stream-client";

const SUGGESTIONS = [
  "Diseña la pantalla de inicio de un proyecto",
  "Propón el esquema inicial de la base de datos",
  "Escribe las reglas del sistema para el equipo",
];

type ChatWorkspaceProps = {
  initialConversations: ChatConversation[];
  initialConversation: ChatConversation | null;
  initialMessages: ChatMessageModel[];
  projects: ChatProjectOption[];
  applications: ChatApplicationOption[];
  providers: ChatProviderOption[];
  modes: ChatModeOption[];
};

type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function apiJson<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    });
    if (response.status === 204) return { ok: true, data: undefined as T };
    const payload: unknown = await response.json();
    const record = asRecord(payload);
    if (!response.ok) {
      const error = toChatError(record?.error);
      return { ok: false, error: error?.message ?? "La solicitud falló." };
    }
    return { ok: true, data: record?.data as T };
  } catch {
    return { ok: false, error: "No se pudo conectar con el servidor." };
  }
}

function makeRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function defaultProvider(providers: readonly ChatProviderOption[]): ChatProviderOption | null {
  return providers.find((provider) => provider.configured) ?? providers[0] ?? null;
}

function selectionFromMessages(
  messages: readonly ChatMessageModel[],
  providers: readonly ChatProviderOption[],
  modes: readonly ChatModeOption[],
): { provider: string; model: string; mode: string } {
  const last = [...messages]
    .reverse()
    .find(
      (message) => message.role === "assistant" && typeof message.metadata.provider === "string",
    );
  const metaProvider = typeof last?.metadata.provider === "string" ? last.metadata.provider : "";
  const provider = providers.find((item) => item.id === metaProvider) ?? defaultProvider(providers);
  const metaModel = typeof last?.metadata.model === "string" ? last.metadata.model : "";
  const model =
    provider?.models.find((item) => item.id === metaModel)?.id ?? provider?.models[0]?.id ?? "";
  const metaMode = typeof last?.metadata.mode === "string" ? last.metadata.mode : "";
  const mode = modes.find((item) => item.id === metaMode)?.id ?? modes[0]?.id ?? "thinking";
  return { provider: provider?.id ?? "", model, mode };
}

/** Full chat workspace: history, conversation, selectors, streaming and retry. */
export function ChatWorkspace({
  initialConversations,
  initialConversation,
  initialMessages,
  projects,
  applications,
  providers,
  modes,
}: ChatWorkspaceProps) {
  const initialSelection = selectionFromMessages(initialMessages, providers, modes);
  const [conversations, setConversations] = useState<ChatConversation[]>(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(initialConversation?.id ?? null);
  const [messages, setMessages] = useState<ChatMessageModel[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState("");
  const [creatingNew, setCreatingNew] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [selectedProvider, setSelectedProvider] = useState(initialSelection.provider);
  const [selectedModel, setSelectedModel] = useState(initialSelection.model);
  const [selectedMode, setSelectedMode] = useState(initialSelection.mode);
  const [attachments, setAttachments] = useState<
    {
      kind: "document" | "image" | "audio";
      name: string;
      mimeType?: string;
      text?: string;
      storagePath?: string;
    }[]
  >([]);

  const abortRef = useRef<AbortController | null>(null);
  const creatingNewRef = useRef<Promise<ChatConversation | null> | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const activeConversation =
    conversations.find((conversation) => conversation.id === activeId) ?? null;
  const orderedConversations = [...conversations].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
  const filteredConversations = orderedConversations.filter((conversation) =>
    conversation.title.toLocaleLowerCase().includes(historyQuery.trim().toLocaleLowerCase()),
  );
  const currentProvider =
    providers.find((provider) => provider.id === selectedProvider) ?? defaultProvider(providers);
  const availableApplications = applications.filter(
    (application) => application.projectId === activeConversation?.projectId,
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, streaming]);

  function upsertConversation(next: ChatConversation) {
    setConversations((current) => [next, ...current.filter((item) => item.id !== next.id)]);
  }

  function applySelectionFromMessages(nextMessages: readonly ChatMessageModel[]) {
    const selection = selectionFromMessages(nextMessages, providers, modes);
    if (selection.provider) {
      setSelectedProvider(selection.provider);
      setSelectedModel(selection.model);
    }
    setSelectedMode(selection.mode);
  }

  async function refreshConversation(
    conversationId: string,
    options: { waitForSettled?: boolean } = {},
  ): Promise<void> {
    const attempts = options.waitForSettled ? 6 : 1;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      const result = await apiJson<{ conversation: unknown; messages: unknown }>(
        `/api/v1/conversations/${conversationId}`,
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const conversation = toChatConversation(asRecord(result.data)?.conversation);
      if (conversation) upsertConversation(conversation);
      const rawMessages = asRecord(result.data)?.messages;
      const loaded = Array.isArray(rawMessages)
        ? rawMessages
            .map(toChatMessage)
            .filter((message): message is ChatMessageModel => message !== null)
        : [];
      setMessages(loaded);
      applySelectionFromMessages(loaded);
      const unsettled = loaded.some(
        (message) => message.status === "pending" || message.status === "streaming",
      );
      if (!unsettled || attempt === attempts - 1) return;
      await new Promise((resolve) => window.setTimeout(resolve, 700));
    }
  }

  async function loadConversation(conversationId: string): Promise<void> {
    setHistoryOpen(false);
    setError(null);
    setActiveId(conversationId);
    window.history.replaceState(null, "", `/chat?c=${conversationId}`);
    await refreshConversation(conversationId);
  }

  function createNewConversation(): Promise<ChatConversation | null> {
    if (creatingNewRef.current) return creatingNewRef.current;
    setCreatingNew(true);
    const task = (async (): Promise<ChatConversation | null> => {
      try {
        const result = await apiJson<unknown>("/api/v1/conversations", {
          method: "POST",
          body: JSON.stringify({ title: "Nueva conversación" }),
        });
        if (!result.ok) {
          setError(result.error);
          return null;
        }
        const conversation = toChatConversation(result.data);
        if (!conversation) {
          setError("No se pudo crear la conversación.");
          return null;
        }
        upsertConversation(conversation);
        setActiveId(conversation.id);
        setMessages([]);
        setError(null);
        setDraft("");
        setHistoryOpen(false);
        window.history.replaceState(null, "", `/chat?c=${conversation.id}`);
        return conversation;
      } finally {
        creatingNewRef.current = null;
        setCreatingNew(false);
      }
    })();
    creatingNewRef.current = task;
    return task;
  }

  async function send(rawContent?: string, retryMessageId?: string): Promise<void> {
    if (streaming) return;
    const content = (rawContent ?? draft).trim();
    if (!retryMessageId && content.length === 0) return;

    const pendingCreation = creatingNewRef.current;
    let conversation = pendingCreation ? await pendingCreation : activeConversation;
    if (!pendingCreation && !conversation) conversation = await createNewConversation();
    if (!conversation) return;
    if (conversation.status === "archived") {
      setError("Restaura la conversación antes de continuar.");
      return;
    }

    const requestId = makeRequestId();
    const optimisticUserId = `temp-user-${requestId}`;
    const optimisticAssistantId = `temp-assistant-${requestId}`;
    const now = new Date().toISOString();

    if (retryMessageId) {
      setMessages((current) =>
        current.map((message) =>
          message.id === retryMessageId
            ? { ...message, content: "", status: "pending", errorCode: null }
            : message,
        ),
      );
    } else {
      setDraft("");
      setAttachments([]);
      setMessages((current) => [
        ...current,
        {
          id: optimisticUserId,
          conversationId: conversation.id,
          role: "user",
          content,
          status: "completed",
          requestId,
          errorCode: null,
          editedAt: null,
          metadata: {},
          createdAt: now,
        },
        {
          id: optimisticAssistantId,
          conversationId: conversation.id,
          role: "assistant",
          content: "",
          status: "pending",
          requestId: `${requestId}:assistant`,
          errorCode: null,
          editedAt: null,
          metadata: {},
          createdAt: now,
        },
      ]);
    }

    setStreaming(true);
    setError(null);
    const abort = new AbortController();
    abortRef.current = abort;
    let assistantId = retryMessageId ?? optimisticAssistantId;
    let abortedByUser = false;

    try {
      const response = await fetch(`/api/v1/conversations/${conversation.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          requestId,
          mode: selectedMode,
          provider: selectedProvider,
          model: selectedModel,
          ...(retryMessageId ? { retryMessageId } : {}),
          attachments,
        }),
        signal: abort.signal,
      });

      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);
        const requestError = toChatError(asRecord(asRecord(payload)?.error));
        setError(requestError?.message ?? "No se pudo enviar el mensaje.");
        setMessages((current) =>
          current.map((item) =>
            item.id === assistantId
              ? { ...item, status: "error", errorCode: requestError?.code ?? "unknown" }
              : item,
          ),
        );
        abortedByUser = true;
        return;
      }

      await readSse(response, (event, data) => {
        const record = asRecord(data);
        if (event === "user-message") {
          const message = toChatMessage(data);
          if (message) {
            setMessages((current) =>
              current.map((item) => (item.id === optimisticUserId ? message : item)),
            );
          }
        } else if (event === "assistant-start") {
          const message = toChatMessage(data);
          if (message) {
            assistantId = message.id;
            setMessages((current) =>
              current.map((item) =>
                item.id === optimisticAssistantId || item.id === retryMessageId ? message : item,
              ),
            );
          }
        } else if (event === "delta") {
          const text = typeof record?.text === "string" ? record.text : "";
          if (text) {
            setMessages((current) =>
              current.map((item) =>
                item.id === assistantId
                  ? { ...item, content: item.content + text, status: "streaming" }
                  : item,
              ),
            );
          }
        } else if (event === "done") {
          const message = toChatMessage(record?.message);
          const nextConversation = toChatConversation(record?.conversation);
          if (message) {
            assistantId = message.id;
            setMessages((current) =>
              current.map((item) =>
                item.id === assistantId ||
                item.id === optimisticAssistantId ||
                item.id === retryMessageId
                  ? message
                  : item,
              ),
            );
          }
          if (nextConversation) upsertConversation(nextConversation);
        } else if (event === "error") {
          const streamError = toChatError(record?.error);
          if (streamError) setError(streamError.message);
          const message = toChatMessage(record?.assistantMessage);
          const nextConversation = toChatConversation(record?.conversation);
          if (message) {
            assistantId = message.id;
            setMessages((current) =>
              current.map((item) =>
                item.id === assistantId ||
                item.id === optimisticAssistantId ||
                item.id === retryMessageId
                  ? message
                  : item,
              ),
            );
          }
          if (nextConversation) upsertConversation(nextConversation);
        }
      });
    } catch (caught) {
      const aborted =
        abort.signal.aborted || (caught instanceof DOMException && caught.name === "AbortError");
      if (!aborted) setError("Se perdió la conexión con el servidor.");
      setMessages((current) =>
        current.map((item) =>
          item.id === assistantId
            ? {
                ...item,
                status: aborted ? "cancelled" : "error",
                errorCode: aborted ? "aborted" : "interrupted",
              }
            : item,
        ),
      );
      abortedByUser = true;
    } finally {
      abortRef.current = null;
      setStreaming(false);
      if (abortedByUser) {
        window.setTimeout(
          () => void refreshConversation(conversation.id, { waitForSettled: true }),
          400,
        );
      } else {
        await refreshConversation(conversation.id);
      }
    }
  }

  function cancelStreaming() {
    abortRef.current?.abort();
  }

  async function editMessage(messageId: string, content: string): Promise<void> {
    if (!activeId) return;
    const result = await apiJson<unknown>(
      `/api/v1/conversations/${activeId}/messages/${messageId}`,
      { method: "PATCH", body: JSON.stringify({ content }) },
    );
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const updated = toChatMessage(result.data);
    if (updated) {
      setMessages((current) =>
        current.map((message) => (message.id === messageId ? updated : message)),
      );
    }
  }

  async function deleteMessage(messageId: string): Promise<void> {
    if (!activeId) return;
    const result = await apiJson<void>(`/api/v1/conversations/${activeId}/messages/${messageId}`, {
      method: "DELETE",
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessages((current) => current.filter((message) => message.id !== messageId));
  }

  async function renameConversation(conversationId: string, title: string): Promise<void> {
    const result = await apiJson<unknown>(`/api/v1/conversations/${conversationId}`, {
      method: "PATCH",
      body: JSON.stringify({ title }),
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const updated = toChatConversation(result.data);
    if (updated) upsertConversation(updated);
    setRenamingId(null);
    setRenameValue("");
  }

  async function setConversationArchived(
    conversation: ChatConversation,
    archived: boolean,
  ): Promise<void> {
    const result = await apiJson<unknown>(`/api/v1/conversations/${conversation.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: archived ? "archived" : "active" }),
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const updated = toChatConversation(result.data);
    if (updated) upsertConversation(updated);
    if (archived && activeId === conversation.id) {
      setActiveId(null);
      setMessages([]);
      window.history.replaceState(null, "", "/chat");
    }
  }

  async function removeConversation(conversation: ChatConversation): Promise<void> {
    const result = await apiJson<void>(`/api/v1/conversations/${conversation.id}`, {
      method: "DELETE",
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setConversations((current) => current.filter((item) => item.id !== conversation.id));
    if (activeId === conversation.id) {
      setActiveId(null);
      setMessages([]);
      window.history.replaceState(null, "", "/chat");
    }
  }

  async function updateLinks(projectId: string, applicationId: string): Promise<void> {
    if (!activeConversation) return;
    const result = await apiJson<unknown>(`/api/v1/conversations/${activeConversation.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        projectId: projectId || null,
        applicationId: applicationId || null,
      }),
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const updated = toChatConversation(result.data);
    if (updated) upsertConversation(updated);
  }

  return (
    <div className="chat-app">
      <aside
        className={historyOpen ? "chat-history chat-history--open" : "chat-history"}
        aria-label="Historial de conversaciones"
      >
        <div className="chat-history__top">
          <p className="chat-history__title">Conversaciones</p>
          <Button
            type="button"
            size="sm"
            loading={creatingNew}
            disabled={creatingNew}
            onClick={() => void createNewConversation()}
          >
            <PlusIcon />
            Nueva
          </Button>
        </div>

        <div className="chat-history__search">
          <label className="gp-visually-hidden" htmlFor="chat-history-search">
            Buscar conversaciones
          </label>
          <Input
            id="chat-history-search"
            value={historyQuery}
            placeholder="Buscar conversaciones…"
            onChange={(event) => setHistoryQuery(event.target.value)}
          />
        </div>

        {orderedConversations.length === 0 ? (
          <p className="chat-history__empty">Todavía no hay conversaciones.</p>
        ) : filteredConversations.length === 0 ? (
          <p className="chat-history__empty">No hay conversaciones que coincidan.</p>
        ) : (
          <ul className="chat-history__list">
            {filteredConversations.map((conversation) => {
              const active = conversation.id === activeId;
              return (
                <li
                  key={conversation.id}
                  className={
                    active ? "chat-history__row chat-history__row--active" : "chat-history__row"
                  }
                >
                  {renamingId === conversation.id ? (
                    <form
                      className="chat-history__rename"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void renameConversation(conversation.id, renameValue);
                      }}
                    >
                      <label className="gp-visually-hidden" htmlFor={`rename-${conversation.id}`}>
                        Título de la conversación
                      </label>
                      <Input
                        id={`rename-${conversation.id}`}
                        value={renameValue}
                        maxLength={200}
                        onChange={(event) => setRenameValue(event.target.value)}
                      />
                      <div className="chat-history__actions">
                        <Button type="submit" size="sm">
                          Guardar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setRenamingId(null)}
                        >
                          Cancelar
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="chat-history__item"
                        onClick={() => void loadConversation(conversation.id)}
                        aria-current={active ? "true" : undefined}
                      >
                        <span className="chat-history__name">{conversation.title}</span>
                        {conversation.status === "archived" ? (
                          <span className="chat-history__tag">archivada</span>
                        ) : null}
                      </button>
                      <div className="chat-history__actions">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setRenamingId(conversation.id);
                            setRenameValue(conversation.title);
                          }}
                        >
                          Renombrar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            void setConversationArchived(
                              conversation,
                              conversation.status === "active",
                            )
                          }
                        >
                          {conversation.status === "active" ? "Archivar" : "Restaurar"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => void removeConversation(conversation)}
                        >
                          Eliminar
                        </Button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </aside>

      {historyOpen ? (
        <button
          type="button"
          className="chat-history__scrim"
          aria-label="Cerrar historial"
          onClick={() => setHistoryOpen(false)}
        />
      ) : null}

      <section className="chat-main">
        <header className="chat-toolbar">
          <div className="chat-toolbar__left">
            <span className="chat-toolbar__mobile">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setHistoryOpen(true)}
              >
                Historial
              </Button>
            </span>
            <h2 className="chat-toolbar__title">{activeConversation?.title ?? "Chat"}</h2>
          </div>
          <div className="chat-toolbar__controls">
            <label className="chat-select">
              <span>Modo</span>
              <select
                value={selectedMode}
                onChange={(event) => setSelectedMode(event.target.value)}
              >
                {modes.map((mode) => (
                  <option key={mode.id} value={mode.id} title={mode.description}>
                    {mode.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="chat-select">
              <span>Proveedor</span>
              <select
                value={selectedProvider}
                onChange={(event) => {
                  const nextId = event.target.value;
                  setSelectedProvider(nextId);
                  const next = providers.find((provider) => provider.id === nextId);
                  setSelectedModel(next?.models[0]?.id ?? "");
                }}
              >
                {providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.name}
                    {provider.configured ? "" : " (sin clave)"}
                  </option>
                ))}
              </select>
            </label>
            <label className="chat-select">
              <span>Modelo</span>
              <select
                value={selectedModel}
                onChange={(event) => setSelectedModel(event.target.value)}
              >
                {(currentProvider?.models ?? []).map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.displayName}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </header>

        {activeConversation ? (
          <div className="chat-links">
            <label className="chat-select">
              <span>Proyecto</span>
              <select
                value={activeConversation.projectId ?? ""}
                onChange={(event) => {
                  const projectId = event.target.value;
                  const applicationId = applications.find(
                    (application) =>
                      application.id === activeConversation.applicationId &&
                      application.projectId === projectId,
                  )
                    ? (activeConversation.applicationId ?? "")
                    : "";
                  void updateLinks(projectId, applicationId);
                }}
              >
                <option value="">Sin proyecto</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="chat-select">
              <span>Aplicación</span>
              <select
                value={activeConversation.applicationId ?? ""}
                disabled={!activeConversation.projectId}
                onChange={(event) =>
                  void updateLinks(activeConversation.projectId ?? "", event.target.value)
                }
              >
                <option value="">Sin aplicación</option>
                {availableApplications.map((application) => (
                  <option key={application.id} value={application.id}>
                    {application.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}

        <div className="chat__scroll" role="log" aria-live="polite" aria-label="Conversación">
          <div className="chat__inner">
            {messages.length === 0 && !streaming ? (
              <EmptyState
                icon={<SparkIcon size={24} />}
                title="¿Qué quieres construir hoy?"
                description="Describe un proyecto, crea una aplicación o continúa un trabajo. La conversación se guarda en tu espacio."
                action={
                  <ul className="suggestions">
                    {SUGGESTIONS.map((suggestion) => (
                      <li key={suggestion}>
                        <button
                          type="button"
                          className="suggestion"
                          onClick={() => void send(suggestion)}
                        >
                          {suggestion}
                        </button>
                      </li>
                    ))}
                  </ul>
                }
              />
            ) : (
              messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  busy={streaming}
                  onRetry={(messageId) => void send(undefined, messageId)}
                  onEdit={editMessage}
                  onDelete={deleteMessage}
                />
              ))
            )}
            <div ref={endRef} />
          </div>
        </div>

        {error ? (
          <div className="chat__error" role="alert">
            <span>{error}</span>
            <Button type="button" size="sm" variant="ghost" onClick={() => setError(null)}>
              Cerrar
            </Button>
          </div>
        ) : null}

        <div className="chat__footer">
          <div className="chat__inner">
            {activeConversation?.status === "archived" ? (
              <p className="chat__archived">
                Esta conversación está archivada. Restáurala para continuar.
              </p>
            ) : (
              <ChatComposer
                value={draft}
                onChange={setDraft}
                onSubmit={() => void send()}
                onCancel={cancelStreaming}
                streaming={streaming}
                attachments={attachments}
                onAttachmentsChange={setAttachments}
              />
            )}
            <p className="chat__disclaimer">
              Las respuestas las genera el modelo elegido. Pueden contener errores; revisa la
              información importante.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
