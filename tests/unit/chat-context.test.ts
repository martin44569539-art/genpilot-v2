import { describe, expect, it } from "vitest";
import type { Application, Conversation, Message, Project } from "@genpilot/database";
import {
  CHAT_MODES,
  CHAT_MODE_CONFIG,
  buildChatContext,
  buildSystemPrompt,
  isChatMode,
} from "@genpilot/chat";

const conversation: Conversation = {
  id: "10000000-0000-4000-8000-000000000001",
  workspaceId: "20000000-0000-4000-8000-000000000001",
  projectId: "30000000-0000-4000-8000-000000000001",
  applicationId: "40000000-0000-4000-8000-000000000001",
  title: "Landing",
  status: "active",
  archivedAt: null,
  createdBy: "50000000-0000-4000-8000-000000000001",
  createdAt: "2026-12-18T00:00:00.000Z",
  updatedAt: "2026-12-18T00:00:00.000Z",
};

const project: Project = {
  id: "30000000-0000-4000-8000-000000000001",
  workspaceId: conversation.workspaceId,
  name: "Demo project",
  slug: "demo-project",
  description: "Sitio de ejemplo",
  status: "active",
  createdBy: conversation.createdBy,
  createdAt: "2026-12-18T00:00:00.000Z",
  updatedAt: "2026-12-18T00:00:00.000Z",
};

const application: Application = {
  id: "40000000-0000-4000-8000-000000000001",
  projectId: project.id,
  name: "Demo app",
  slug: "demo-app",
  framework: "next",
  status: "ready",
  createdBy: conversation.createdBy,
  createdAt: "2026-12-18T00:00:00.000Z",
  updatedAt: "2026-12-18T00:00:00.000Z",
};

function message(
  id: string,
  role: Message["role"],
  content: string,
  status: Message["status"] = "completed",
): Message {
  return {
    id,
    conversationId: conversation.id,
    role,
    content,
    status,
    requestId: null,
    errorCode: null,
    editedAt: null,
    metadata: {},
    createdBy: null,
    createdAt: "2026-12-18T00:00:00.000Z",
  };
}

describe("chat modes", () => {
  it("defines thinking, coding and creative with their own config", () => {
    expect(CHAT_MODES).toEqual(["thinking", "coding", "creative"]);
    for (const mode of CHAT_MODES) {
      const config = CHAT_MODE_CONFIG[mode];
      expect(config.instruction.length).toBeGreaterThan(20);
      expect(config.maxTokens).toBeGreaterThan(0);
      expect(config.temperature).toBeGreaterThanOrEqual(0);
    }
    expect(new Set(CHAT_MODES.map((mode) => CHAT_MODE_CONFIG[mode].instruction)).size).toBe(3);
    expect(isChatMode("coding")).toBe(true);
    expect(isChatMode("other")).toBe(false);
  });
});

describe("context builder", () => {
  it("includes mode, project and application context in the system prompt", () => {
    const system = buildSystemPrompt({
      conversation,
      project,
      application,
      applications: [application],
      messages: [],
      mode: "coding",
    });
    expect(system).toContain(CHAT_MODE_CONFIG.coding.instruction);
    expect(system).toContain("Demo project");
    expect(system).toContain("Demo app");
  });

  it("keeps completed history in order and drops failed assistant answers", () => {
    const context = buildChatContext({
      conversation,
      project,
      application,
      applications: [application],
      mode: "thinking",
      messages: [
        message("m1", "user", "Primera pregunta"),
        message("m2", "assistant", "Respuesta correcta"),
        message("m3", "assistant", "Respuesta fallida", "error"),
        message("m4", "user", "Segunda pregunta"),
      ],
    });
    expect(context.messages[0]?.role).toBe("system");
    expect(context.messages.slice(1).map((item) => item.content)).toEqual([
      "Primera pregunta",
      "Respuesta correcta",
      "Segunda pregunta",
    ]);
    expect(context.truncated).toBe(false);
    expect(context.includedMessages).toBe(3);
  });

  it("trims the oldest messages to respect the character budget", () => {
    const long = "x".repeat(200);
    const context = buildChatContext({
      conversation,
      messages: [
        message("m1", "user", long),
        message("m2", "assistant", long),
        message("m3", "user", "última"),
      ],
      mode: "creative",
      charBudget: 260,
    });
    expect(context.truncated).toBe(true);
    expect(context.messages[context.messages.length - 1]?.content).toBe("última");
    expect(context.messages.some((item) => item.content === long)).toBe(false);
  });

  it("prepares attachment names for Phase 10 without sending binary data", () => {
    const context = buildChatContext({
      conversation,
      messages: [message("m1", "user", "Mira el documento")],
      mode: "thinking",
      attachments: [{ kind: "document", name: "brief.pdf", mimeType: "application/pdf" }],
    });
    expect(context.messages[0]?.content).toContain("document:brief.pdf");
    expect(context.attachments).toHaveLength(1);
  });
});
