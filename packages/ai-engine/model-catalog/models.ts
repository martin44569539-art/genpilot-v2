import type { AiModel, AiProviderId } from "../core/types";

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
    id: "openai/gpt-oss-120b",
    provider: "groq",
    displayName: "GPT-OSS 120B",
    contextWindow: 131072,
    maxOutputTokens: 65536,
    capabilities: ["chat", "code", "reasoning", "analysis"],
  },
  {
    id: "openai/gpt-oss-20b",
    provider: "groq",
    displayName: "GPT-OSS 20B",
    contextWindow: 131072,
    maxOutputTokens: 65536,
    capabilities: ["chat", "code", "summarize", "classify", "extract"],
  },
  {
    id: "qwen/qwen3.8-27b",
    provider: "groq",
    displayName: "Qwen3.8 27B",
    contextWindow: 131072,
    maxOutputTokens: 16384,
    capabilities: ["chat", "code", "reasoning", "analysis"],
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
