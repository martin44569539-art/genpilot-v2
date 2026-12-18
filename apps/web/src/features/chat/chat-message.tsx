"use client";

import { Button, Spinner, Textarea } from "@genpilot/ui";
import { cn } from "@genpilot/shared";
import { useState } from "react";
import type { ChatMessage as ChatMessageModel } from "@/features/chat/chat-types";

const ERROR_LABELS: Record<string, string> = {
  interrupted: "La respuesta se interrumpió. Puedes reintentarla.",
  aborted: "La respuesta se canceló.",
  unconfigured: "El proveedor de IA no está configurado.",
  rate_limited: "El proveedor alcanzó su límite de uso.",
  timeout: "El proveedor tardó demasiado.",
  output_limit: "La respuesta superó el límite del modelo.",
};

export type ChatMessageProps = {
  message: ChatMessageModel;
  busy: boolean;
  onRetry?: (messageId: string) => void;
  onEdit?: (messageId: string, content: string) => Promise<void>;
  onDelete?: (messageId: string) => Promise<void>;
};

/** One message in the conversation panel. */
export function ChatMessage({ message, busy, onRetry, onEdit, onDelete }: ChatMessageProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const label = message.role === "user" ? "Tú" : "GenPilot";
  const isUser = message.role === "user";
  const pending = message.role === "assistant" && message.status === "pending";
  const streaming = message.role === "assistant" && message.status === "streaming";
  const failed = message.status === "error" || message.status === "cancelled";
  const provider = typeof message.metadata.provider === "string" ? message.metadata.provider : "";
  const model = typeof message.metadata.model === "string" ? message.metadata.model : "";
  const mode = typeof message.metadata.mode === "string" ? message.metadata.mode : "";

  async function saveEdit() {
    if (!onEdit) return;
    const content = draft.trim();
    if (!content) return;
    await onEdit(message.id, content);
    setEditing(false);
  }

  return (
    <article className={cn("message", `message--${isUser ? "user" : "assistant"}`)}>
      <p className="message__author">
        {label}
        {!isUser && (provider || model) ? (
          <span className="message__meta">
            {provider}
            {model ? ` · ${model}` : ""}
            {mode ? ` · ${mode}` : ""}
          </span>
        ) : null}
      </p>

      {editing ? (
        <div className="message__edit">
          <label className="gp-visually-hidden" htmlFor={`edit-${message.id}`}>
            Editar mensaje
          </label>
          <Textarea
            id={`edit-${message.id}`}
            rows={3}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="message__actions">
            <Button type="button" size="sm" onClick={() => void saveEdit()}>
              Guardar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setDraft(message.content);
                setEditing(false);
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <div className={cn("message__bubble", pending && "message__bubble--pending")}>
          {pending ? (
            <>
              <Spinner label="GenPilot está pensando" />
              <span className="message__pending-text">GenPilot está pensando…</span>
            </>
          ) : (
            <p className="message__text">
              {message.content}
              {streaming ? <span className="message__cursor" aria-hidden="true" /> : null}
            </p>
          )}
        </div>
      )}

      {failed && !editing ? (
        <div className="message__status message__status--error" role="status">
          <span>{ERROR_LABELS[message.errorCode ?? ""] ?? "La respuesta falló."}</span>
          {onRetry ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => onRetry(message.id)}
            >
              Reintentar
            </Button>
          ) : null}
        </div>
      ) : null}

      {message.status === "cancelled" && !failed ? (
        <p className="message__status">Respuesta cancelada.</p>
      ) : null}

      {isUser && !editing ? (
        <div className="message__actions">
          {message.editedAt ? <span className="message__edited">editado</span> : null}
          {onEdit ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setDraft(message.content);
                setEditing(true);
              }}
            >
              Editar
            </Button>
          ) : null}
          {onDelete ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => void onDelete(message.id)}
            >
              Borrar
            </Button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
