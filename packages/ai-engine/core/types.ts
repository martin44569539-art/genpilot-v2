import type { AiError } from "./errors";

/** Identifiers for the providers this engine can drive. */
export type AiProviderId = "openrouter" | "groq" | "gemini" | "mistral";

export const AI_PROVIDER_IDS: readonly AiProviderId[] = [
  "openrouter",
  "groq",
  "gemini",
  "mistral",
] as const;

export type AiRole = "system" | "user" | "assistant" | "tool";

export type AiMessage = {
  role: AiRole;
  content: string;
  name?: string;
};

export type AiFinishReason =
  "stop" | "length" | "content_filter" | "tool_calls" | "error" | "unknown";

export type AiUsage = {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
};

export type AiCompletionRequest = {
  model?: string;
  messages?: readonly AiMessage[];
  prompt?: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
};

export type AiCompletion = {
  provider: AiProviderId;
  model: string;
  content: string;
  usage: AiUsage;
  finishReason: AiFinishReason;
  latencyMs: number;
  createdAt: string;
  raw?: unknown;
};

/** Events of a streaming completion. Errors are values, not thrown. */
export type AiStreamEvent =
  | { type: "delta"; text: string }
  | { type: "done"; completion: AiCompletion }
  | { type: "error"; error: AiError };

export type AiTask =
  "chat" | "code" | "summarize" | "classify" | "extract" | "reasoning" | "analysis" | "default";

export type AiModel = {
  id: string;
  provider: AiProviderId;
  displayName: string;
  contextWindow?: number;
  maxOutputTokens?: number;
  inputCostPerMillionTokens?: number;
  outputCostPerMillionTokens?: number;
  capabilities?: readonly string[];
};

export type AiProviderConfig = {
  apiKey?: string;
  baseUrl?: string;
  timeoutMs?: number;
  headers?: Readonly<Record<string, string>>;
  appTitle?: string;
  siteUrl?: string;
};

export type AiProviderStatus = "configured" | "unconfigured";

export type AiModelSelection = {
  provider: AiProviderId;
  model: string;
  task: AiTask;
  configured: boolean;
  reason?: string;
};
