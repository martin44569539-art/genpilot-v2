"use client";

import { EmptyState, Spinner } from "@genpilot/ui";
import { useEffect, useRef, useState } from "react";
import { SparkIcon } from "@/components/icons";
import { ChatComposer } from "@/features/chat/chat-composer";
import { ChatMessage } from "@/features/chat/chat-message";
import type { ChatRole } from "@/features/chat/chat-message";

type Message = {
  id: number;
  role: ChatRole;
  content: string;
};

const suggestions = [
  "Diseña la pantalla de inicio de un proyecto",
  "Propón el esquema inicial de la base de datos",
  "Escribe las reglas del sistema para el equipo",
];

const DEMO_REPLY =
  "Esta es una vista previa de la interfaz. La respuesta real del modelo se conecta en la fase de IA.";

/** Conversation panel. It keeps messages in memory until the AI phase. */
export function ChatView() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const nextId = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, pending]);

  function addMessage(role: ChatRole, content: string) {
    nextId.current += 1;
    setMessages((current) => [...current, { id: nextId.current, role, content }]);
  }

  function send(text: string) {
    const content = text.trim();
    if (!content || pending) return;
    addMessage("user", content);
    setDraft("");
    setPending(true);
    window.setTimeout(() => {
      addMessage("assistant", DEMO_REPLY);
      setPending(false);
    }, 900);
  }

  return (
    <div className="chat">
      <div className="chat__scroll" role="log" aria-live="polite" aria-label="Conversación">
        <div className="chat__inner">
          {messages.length === 0 && !pending ? (
            <EmptyState
              icon={<SparkIcon size={24} />}
              title="¿Qué quieres construir hoy?"
              description="Escribe una idea y GenPilot la convierte en un plan. Sin datos personales todavía: esto es una vista previa del diseño."
              action={
                <ul className="suggestions">
                  {suggestions.map((suggestion) => (
                    <li key={suggestion}>
                      <button type="button" className="suggestion" onClick={() => send(suggestion)}>
                        {suggestion}
                      </button>
                    </li>
                  ))}
                </ul>
              }
            />
          ) : (
            messages.map((message) => (
              <ChatMessage key={message.id} role={message.role} content={message.content} />
            ))
          )}

          {pending ? (
            <div className="message message--assistant">
              <p className="message__author">GenPilot</p>
              <div className="message__bubble message__bubble--pending">
                <Spinner label="GenPilot está escribiendo" />
                <div className="gp-typing" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </div>
          ) : null}

          <div ref={endRef} />
        </div>
      </div>

      <div className="chat__footer">
        <div className="chat__inner">
          <ChatComposer
            value={draft}
            onChange={setDraft}
            onSubmit={() => send(draft)}
            disabled={pending}
          />
          <p className="chat__disclaimer">
            Vista previa sin IA. Las respuestas son un texto de ejemplo.
          </p>
        </div>
      </div>
    </div>
  );
}
