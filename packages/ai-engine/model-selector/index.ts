import type { AiModelSelection, AiProviderId, AiTask } from "../core/types.js";
import { AI_PROVIDER_IDS } from "../core/types.js";
import { defaultModelFor, hasModel } from "../model-catalog/catalog.js";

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
  availableProviders?: readonly AiProviderId[];
  configuredProviders?: readonly AiProviderId[];
  preferences?: { get(task: AiTask): AiModelSelection | undefined } | undefined;
  fallback?: boolean;
};

export function defaultModelForFunction(task: AiTask, provider: AiProviderId): string {
  const taskDefaults = FUNCTION_MODEL_DEFAULTS[task] ?? FUNCTION_MODEL_DEFAULTS.default;
  return taskDefaults[provider] ?? defaultModelFor(provider);
}

export function modelsByFunction(task: AiTask): Readonly<Partial<Record<AiProviderId, string>>> {
  return FUNCTION_MODEL_DEFAULTS[task] ?? FUNCTION_MODEL_DEFAULTS.default;
}

export function selectModel(options: SelectModelOptions = {}): AiModelSelection {
  const task = options.task ?? "chat";

  if (options.manual) {
    return {
      provider: options.manual.provider,
      model: options.manual.model,
      task,
      configured: true,
      reason: "manual",
    };
  }

  if (options.provider && options.model) {
    return {
      provider: options.provider,
      model: options.model,
      task,
      configured: true,
      reason: "manual",
    };
  }

  const preference = options.preferences?.get(task);
  if (preference) {
    return { ...preference, task, reason: "preference" };
  }

  if (options.preferredModel && options.preferredProvider) {
    return {
      provider: options.preferredProvider,
      model: options.preferredModel,
      task,
      configured: true,
      reason: "preferred",
    };
  }

  const available = options.availableProviders ??
    options.configuredProviders ?? [...AI_PROVIDER_IDS];
  const provider = options.preferredProvider ?? options.provider ?? available[0] ?? "openrouter";
  const model = options.preferredModel ?? options.model ?? defaultModelForFunction(task, provider);

  const configured = !options.configuredProviders || options.configuredProviders.includes(provider);

  return {
    provider,
    model,
    task,
    configured,
    reason: "default",
  };
}

export function selectModelManually(
  provider: AiProviderId,
  model: string,
  options: { validate?: boolean } = {},
): AiModelSelection {
  if (options.validate !== false && !hasModel(provider, model)) {
    // Manual selection is allowed to name a model not in the catalog; keep it.
  }
  return {
    provider,
    model,
    task: "chat",
    configured: true,
    reason: "manual",
  };
}

export function validateModelSelection(provider: AiProviderId, model: string): boolean {
  if (!model.trim()) return false;
  if (AI_PROVIDER_IDS.includes(provider)) return true;
  return false;
}
