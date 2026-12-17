import type { AiModelSelection, AiProviderId, AiTask } from "../core/types.js";
import { AI_PROVIDER_IDS } from "../core/types.js";
import { defaultModelFor } from "../model-catalog/catalog.js";

export const FUNCTION_MODEL_DEFAULTS: Readonly<
  Record<AiTask, Readonly<Partial<Record<AiProviderId, string>>>>
> = {
  chat: {
    openrouter: "openai/gpt-4o-mini",
    groq: "llama-3.3-70b-versatile",
    gemini: "gemini-2.0-flash",
    mistral: "mistral-small-latest",
  },
  code: {
    openrouter: "anthropic/claude-3.5-sonnet",
    groq: "llama-3.3-70b-versatile",
    gemini: "gemini-2.0-flash",
    mistral: "codestral-latest",
  },
  summarize: {
    openrouter: "meta-llama/llama-3.3-70b-instruct",
    groq: "llama-3.3-70b-versatile",
    gemini: "gemini-1.5-flash",
    mistral: "mistral-small-latest",
  },
  classify: {
    openrouter: "openai/gpt-4o-mini",
    groq: "llama-3.1-8b-instant",
    gemini: "gemini-2.0-flash",
    mistral: "mistral-small-latest",
  },
  extract: {
    openrouter: "openai/gpt-4o-mini",
    groq: "llama-3.1-8b-instant",
    gemini: "gemini-1.5-flash",
    mistral: "mistral-small-latest",
  },
  reasoning: {
    openrouter: "anthropic/claude-3.5-sonnet",
    groq: "llama-3.3-70b-versatile",
    gemini: "gemini-1.5-pro",
    mistral: "mistral-large-latest",
  },
  analysis: {
    openrouter: "anthropic/claude-3.5-sonnet",
    groq: "llama-3.3-70b-versatile",
    gemini: "gemini-1.5-pro",
    mistral: "mistral-large-latest",
  },
  default: {
    openrouter: "openai/gpt-4o-mini",
    groq: "llama-3.3-70b-versatile",
    gemini: "gemini-2.0-flash",
    mistral: "mistral-small-latest",
  },
};

export type SelectModelOptions = {
  task?: AiTask;
  provider?: AiProviderId;
  model?: string;
  preferredProvider?: AiProviderId;
  preferredModel?: string;
  manual?: { provider: AiProviderId; model: string };
  configuredProviders?: readonly AiProviderId[];
  preferences?: { get(task: AiTask): AiModelSelection | undefined } | undefined;
};

export function defaultModelForFunction(task: AiTask, provider: AiProviderId): string {
  const taskDefaults = FUNCTION_MODEL_DEFAULTS[task] ?? FUNCTION_MODEL_DEFAULTS.default;
  return taskDefaults[provider] ?? defaultModelFor(provider);
}

export function selectModel(options: SelectModelOptions = {}): AiModelSelection {
  const task = options.task ?? "chat";
  const configuredProviders = options.configuredProviders;
  const isConfigured = (provider: AiProviderId): boolean =>
    !configuredProviders || configuredProviders.includes(provider);

  const manual =
    options.manual ??
    (options.provider && options.model
      ? { provider: options.provider, model: options.model }
      : undefined);
  if (manual) {
    return {
      provider: manual.provider,
      model: manual.model,
      task,
      configured: isConfigured(manual.provider),
      reason: "manual",
    };
  }

  const preference = options.preferences?.get(task);
  if (preference) {
    return {
      ...preference,
      task,
      configured: isConfigured(preference.provider),
      reason: "preference",
    };
  }

  const provider =
    options.preferredProvider ?? options.provider ?? configuredProviders?.[0] ?? "openrouter";
  const model = options.preferredModel ?? options.model ?? defaultModelForFunction(task, provider);
  const preferred = Boolean(options.preferredProvider && options.preferredModel);

  return {
    provider,
    model,
    task,
    configured: isConfigured(provider),
    reason: preferred ? "preferred" : "default",
  };
}

export function selectModelManually(provider: AiProviderId, model: string): AiModelSelection {
  return {
    provider,
    model,
    task: "chat",
    configured: true,
    reason: "manual",
  };
}

export function validateModelSelection(provider: AiProviderId, model: string): boolean {
  return model.trim().length > 0 && AI_PROVIDER_IDS.includes(provider);
}
