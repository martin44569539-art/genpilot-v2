import { runAiTask } from "@genpilot/ai-engine";
import { searchChunks } from "@genpilot/knowledge";
import {
  createKnowledgeChunk,
  listKnowledgeChunksBySource,
  listKnowledgeSources,
} from "@genpilot/database";
import type { DatabaseClient } from "@genpilot/database";
import type { AgentConfig, AgentSession } from "./types";

export type AgentRuntimeDeps = {
  client: DatabaseClient;
  knowledgeAgentId?: string;
};

export class AgentRuntime {
  private readonly config: AgentConfig;
  private readonly client: DatabaseClient;
  private readonly sessions = new Map<string, AgentSession>();

  constructor(config: AgentConfig, client: DatabaseClient) {
    this.config = config;
    this.client = client;
  }

  async retrieveKnowledge(query: string): Promise<string[]> {
    const sources = await listKnowledgeSources(this.client, this.config.knowledgeAgentId);
    if (!sources.ok) return [];
    const chunks: { id: string; content: string }[] = [];
    for (const source of sources.data) {
      const result = await listKnowledgeChunksBySource(this.client, source.id);
      if (result.ok) {
        for (const chunk of result.data) chunks.push({ id: chunk.id, content: chunk.content });
      }
    }
    const ranked = searchChunks(chunks, query);
    return ranked.map((item) => item.content);
  }

  async run(
    visitorId: string,
    input: string,
  ): Promise<{ ok: boolean; text: string; error?: string }> {
    if (!this.config.allowedTools.includes("search_knowledge")) {
      // still allow retrieval for primary agent
    }
    const knowledge = await this.retrieveKnowledge(input);
    const context = knowledge.length > 0 ? `Contexto:\n${knowledge.join("\n")}` : "";
    const result = await runAiTask({
      task: "chat",
      prompt: `${context}\n\nUsuario: ${input}`,
      model: this.config.model,
    });
    if (!result.ok) {
      return { ok: false, text: "", error: result.error.message };
    }
    const text = result.data.content;
    const session = this.sessions.get(visitorId);
    if (session) session.messages.push(input, text);
    return { ok: true, text };
  }

  createSession(visitorId: string, ttlMs: number): AgentSession {
    const now = new Date();
    const session: AgentSession = {
      id: `${this.config.applicationId}-${visitorId}-${now.getTime()}`,
      visitorId,
      applicationId: this.config.applicationId,
      context: {},
      messages: [],
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + ttlMs).toISOString(),
    };
    this.sessions.set(visitorId, session);
    return session;
  }

  getSession(visitorId: string): AgentSession | null {
    return this.sessions.get(visitorId) ?? null;
  }

  isToolAllowed(toolKey: string): boolean {
    return this.config.allowedTools.includes(toolKey);
  }

  isMcpConnectionAllowed(connectionId: string): boolean {
    return this.config.allowedMcpConnections.includes(connectionId);
  }
}

export { createKnowledgeChunk };
