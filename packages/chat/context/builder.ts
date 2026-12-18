import type { AiMessage } from "@genpilot/ai-engine";
import type { Application, Conversation, Message, Project } from "@genpilot/database";
import { CHAT_MODE_CONFIG, type ChatMode } from "./modes";

/**
 * Placeholder for Phase 10 inputs. Phase 9 keeps the shape so documents,
 * images and audio can plug in without changing the context builder.
 */
export type ContextAttachmentKind = "document" | "image" | "audio";

export type ContextAttachment = {
  kind: ContextAttachmentKind;
  name: string;
  mimeType?: string;
  text?: string;
  storagePath?: string;
};

export const DEFAULT_CONTEXT_CHAR_BUDGET = 24000;

export type BuildContextInput = {
  conversation: Conversation;
  project?: Project | null;
  application?: Application | null;
  applications?: readonly Application[];
  messages: readonly Message[];
  mode: ChatMode;
  charBudget?: number;
  attachments?: readonly ContextAttachment[];
};

export type ChatContext = {
  system: string;
  messages: AiMessage[];
  includedMessages: number;
  truncated: boolean;
  attachments: readonly ContextAttachment[];
  charBudget: number;
};

function describeProject(project: Project, applications: readonly Application[]): string {
  const lines = [`Project: ${project.name} (slug: ${project.slug}, status: ${project.status}).`];
  if (project.description.trim()) lines.push(`Project description: ${project.description.trim()}`);
  if (applications.length > 0) {
    lines.push(
      `Applications: ${applications.map((application) => `${application.name} [${application.framework}, ${application.status}]`).join("; ")}.`,
    );
  }
  return lines.join(" ");
}

function describeApplication(application: Application): string {
  return `Active application: ${application.name} (slug: ${application.slug}, framework: ${application.framework}, status: ${application.status}).`;
}

export function buildSystemPrompt(input: BuildContextInput): string {
  const mode = CHAT_MODE_CONFIG[input.mode];
  const parts = [mode.instruction, "Answer in the user's language unless they ask otherwise."];

  if (input.project) {
    parts.push(describeProject(input.project, input.applications ?? []));
  }
  if (input.application) {
    parts.push(describeApplication(input.application));
  }
  if (input.messages.length === 0) {
    parts.push(`This conversation is titled "${input.conversation.title}".`);
  }
  if (input.attachments && input.attachments.length > 0) {
    const names = input.attachments
      .map((attachment) => `${attachment.kind}:${attachment.name}`)
      .join(", ");
    parts.push(`Attachments: ${names}.`);
    const texts = input.attachments
      .filter(
        (attachment) => typeof attachment.text === "string" && attachment.text.trim().length > 0,
      )
      .map((attachment) => `--- ${attachment.name} ---\n${attachment.text!.trim()}`)
      .join("\n\n");
    if (texts) parts.push(`Attachment contents:\n${texts}`);
  }
  return parts.join("\n\n");
}

/** Keeps only messages that carry context for the model. */
function isContextMessage(message: Message): boolean {
  if (message.role === "system" || message.role === "tool") return false;
  if (message.role === "assistant" && message.status !== "completed") return false;
  return message.content.trim().length > 0;
}

/**
 * Builds the messages sent to the model. It drops the oldest messages when
 * the character budget is reached, but always keeps the latest message.
 */
export function buildChatContext(input: BuildContextInput): ChatContext {
  const charBudget = input.charBudget ?? DEFAULT_CONTEXT_CHAR_BUDGET;
  const system = buildSystemPrompt(input);
  const candidates = input.messages.filter(isContextMessage);

  const chosen: AiMessage[] = [];
  let used = system.length;
  let truncated = false;

  for (let index = candidates.length - 1; index >= 0; index -= 1) {
    const message = candidates[index];
    if (!message) continue;
    const cost = message.content.length;
    const isLatest = chosen.length === 0;
    if (!isLatest && used + cost > charBudget) {
      truncated = true;
      break;
    }
    chosen.unshift({ role: message.role, content: message.content });
    used += cost;
    if (used > charBudget) {
      truncated = true;
      break;
    }
  }

  return {
    system,
    messages: [{ role: "system", content: system }, ...chosen],
    includedMessages: chosen.length,
    truncated,
    attachments: input.attachments ?? [],
    charBudget,
  };
}
