"use client";

import { Button, Textarea } from "@genpilot/ui";
import type { KeyboardEvent } from "react";
import { SendIcon } from "@/components/icons";

export type ChatComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
};

/** Input for the conversation. Enter sends, Shift+Enter adds a line. */
export function ChatComposer({ value, onChange, onSubmit, disabled = false }: ChatComposerProps) {
  const canSend = value.trim().length > 0 && !disabled;

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (canSend) onSubmit();
    }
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
        Escribe tu mensaje
      </label>
      <Textarea
        id="composer-input"
        className="composer__input"
        rows={1}
        placeholder="Escribe un mensaje. Enter envía, Shift+Enter agrega una línea."
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <Button type="submit" disabled={!canSend} aria-label="Enviar mensaje" loading={disabled}>
        <SendIcon />
        <span className="gp-visually-hidden">Enviar</span>
      </Button>
    </form>
  );
}
