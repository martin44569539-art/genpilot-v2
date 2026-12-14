import { cn } from "@genpilot/shared";

export type ChatRole = "user" | "assistant";

export type ChatMessageProps = {
  role: ChatRole;
  content: string;
};

/** One message in the conversation panel. */
export function ChatMessage({ role, content }: ChatMessageProps) {
  const label = role === "user" ? "Tú" : "GenPilot";

  return (
    <article className={cn("message", `message--${role}`)}>
      <p className="message__author">{label}</p>
      <div className="message__bubble">
        <p className="message__text">{content}</p>
      </div>
    </article>
  );
}
