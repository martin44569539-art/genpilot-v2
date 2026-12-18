"use client";

import { Button, Textarea } from "@genpilot/ui";
import type { KeyboardEvent } from "react";
import { useRef, useState } from "react";
import { SendIcon, PaperclipIcon } from "@/components/icons";
import { guessMimeType } from "@genpilot/multimodal";

export type ChatComposerAttachment = {
  kind: "document" | "image" | "audio";
  name: string;
  mimeType?: string;
  text?: string;
  storagePath?: string;
};

export type ChatComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  streaming?: boolean;
  disabled?: boolean;
  placeholder?: string;
  attachments?: ChatComposerAttachment[];
  onAttachmentsChange?: (next: ChatComposerAttachment[]) => void;
};

/** Input for the conversation. Enter sends, Shift+Enter adds a line. */
export function ChatComposer({
  value,
  onChange,
  onSubmit,
  onCancel,
  streaming = false,
  disabled = false,
  placeholder = "Escribe un mensaje…",
  attachments = [],
  onAttachmentsChange,
}: ChatComposerProps) {
  const canSend = (value.trim().length > 0 || attachments.length > 0) && !disabled && !streaming;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (canSend) onSubmit();
    }
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const next = [...attachments];
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);
        const response = await fetch("/api/v1/attachments", { method: "POST", body: formData });
        const payload = await response.json().catch(() => null);
        const data = (payload as { data?: Record<string, unknown> } | null)?.data;
        if (response.ok && data) {
          const kind =
            data.kind === "image" || data.kind === "audio" || data.kind === "document"
              ? data.kind
              : "document";
          next.push({
            kind,
            name: typeof data.fileName === "string" ? data.fileName : file.name,
            mimeType:
              typeof data.mimeType === "string"
                ? data.mimeType
                : guessMimeType(file.name, file.type),
            text: typeof data.extractedText === "string" ? data.extractedText : undefined,
            storagePath: typeof data.storagePath === "string" ? data.storagePath : undefined,
          });
        }
      }
      onAttachmentsChange?.(next);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function removeAttachment(index: number) {
    const next = attachments.filter((_, i) => i !== index);
    onAttachmentsChange?.(next);
  }

  return (
    <form
      className="composer"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend) onSubmit();
      }}
    >
      <label className="gp-visually-hidden" htmlFor="composer-input">
        Escribe un mensaje
      </label>
      <Textarea
        id="composer-input"
        className="composer__input"
        rows={1}
        placeholder={placeholder}
        value={value}
        disabled={disabled || uploading}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      {attachments.length > 0 ? (
        <ul className="composer__attachments">
          {attachments.map((attachment, index) => (
            <li key={`${attachment.name}-${index}`} className="composer__attachment">
              <span>{attachment.name}</span>
              <button
                type="button"
                onClick={() => removeAttachment(index)}
                aria-label="Quitar archivo"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="gp-visually-hidden"
        onChange={(event) => void handleFiles(event.target.files)}
      />
      <div className="composer__actions">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled || uploading || streaming}
          onClick={() => fileInputRef.current?.click()}
          aria-label="Adjuntar archivo"
        >
          <PaperclipIcon />
        </Button>
        {streaming && onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Detener
          </Button>
        ) : (
          <Button type="submit" disabled={!canSend} aria-label="Enviar mensaje">
            <SendIcon />
            <span className="gp-visually-hidden">Enviar</span>
          </Button>
        )}
      </div>
    </form>
  );
}
