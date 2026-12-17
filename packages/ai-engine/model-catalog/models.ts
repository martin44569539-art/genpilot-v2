import type { AiModel, AiProviderId } from "../core/types.js";

export const OPENROUTER_MODELS: readonly AiModel[] = [
  {
    id: "openai/gpt-4o-mini",
    provider: "openrouter",
    displayName: "GPT-4o mini via OpenRouter",
    contextWindow: 128000,
    maxOutputTokens: 16384,
    inputCostPerMillionTokens: 0.15,
    outputCostPerMillionTokens: 0.6,
    capabilities: ["chat", "code", "analysis"],
  },
  {
    id: "anthropic/claude-3.5-sonnet",
    provider: "openrouter",
    displayName: "Claude 3.5 Sonnet via OpenRouter",
    contextWindow: 200000,
    maxOutputTokens: 8192,
    capabilities: ["chat", "code", "reasoning", "analysis"],
  },
  {
    id: "meta-llama/llama-3.3-70b-instruct",
    provider: "openrouter",
    displayName: "Llama 3.3 70B via OpenRouter",
    contextWindow: 131072,
    maxOutputTokens: 4096,
    capabilities: ["chat", "code", "summarize"],
  },
];

export const GROQ_MODELS: readonly AiModel[] = [
  {
    id: "llama-3.3-70b-versatile",
    provider: "groq",
    displayName: "Llama 3.3 70B Versatile",
    contextWindow: 131072,
    maxOutputTokens: 32768,
    capabilities: ["chat", "code", "summarize", "analysis"],
  },
  {
    id: "llama-3.1-8b-instant",
    provider: "groq",
    displayName: "Llama 3.1 8B Instant",
    contextWindow: 131072,
    maxOutputTokens: 8192,
    capabilities: ["chat", "classify", "extract"],
  },
  {
    id: "mixtral-8x7b-32768",
    provider: "groq",
    displayName: "Mixtral 8x7B",
    contextWindow: 32768,
    maxOutputTokens: 4096,
    capabilities: ["chat", "code"],
  },
];

export const GEMINI_MODELS: readonly AiModel[] = [
  {
    id: "gemini-2.0-flash",
    provider: "gemini",
    displayName: "Gemini 2.0 Flash",
    contextWindow: 1048576,
    maxOutputTokens: 8192,
    capabilities: ["chat", "code", "analysis", "reasoning"],
  },
  {
    id: "gemini-1.5-flash",
    provider: "gemini",
    displayName: "Gemini 1.5 Flash",
    contextWindow: 1048576,
    maxOutputTokens: 8192,
    capabilities: ["chat", "summarize", "extract"],
  },
  {
    id: "gemini-1.5-pro",
    provider: "gemini",
    displayName: "Gemini 1.5 Pro",
    contextWindow: 2097152,
    maxOutputTokens: 8192,
    capabilities: ["chat", "code", "reasoning", "analysis"],
  },
];

export const MISTRAL_MODELS: readonly AiModel[] = [
  {
    id: "mistral-small-latest",
    provider: "mistral",
    displayName: "Mistral Small",
    contextWindow: 32768,
    maxOutputTokens: 8192,
    capabilities: ["chat", "code", "classify"],
  },
  {
    id: "mistral-large-latest",
    provider: "mistral",
    displayName: "Mistral Large",
    contextWindow: 131072,
    maxOutputTokens: 8192,
    capabilities: ["chat", "code", "reasoning", "analysis"],
  },
  {
    id: "codestral-latest",
    provider: "mistral",
    displayName: "Codestral",
    contextWindow: 256000,
    maxOutputTokens: 8192,
    capabilities: ["code"],
  },
];

export const AI_MODELS: readonly AiModel[] = [
  ...OPENROUTER_MODELS,
  ...GROQ_MODELS,
  ...GEMINI_MODELS,
  ...MISTRAL_MODELS,
];

export const MODELS_BY_PROVIDER: Readonly<Record<AiProviderId, readonly AiModel[]>> = {
  openrouter: OPENROUTER_MODELS,
  groq: GROQ_MODELS,
  gemini: GEMINI_MODELS,
  mistral: MISTRAL_MODELS,
};
