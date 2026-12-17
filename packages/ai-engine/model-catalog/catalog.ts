import type { AiModel, AiProviderId } from "../core/types.js";
import { AI_MODELS, MODELS_BY_PROVIDER } from "./models.js";

export function listModels(provider?: AiProviderId): readonly AiModel[] {
  if (provider) return MODELS_BY_PROVIDER[provider] ?? [];
  return AI_MODELS;
}

export function getModel(provider: AiProviderId, modelId: string): AiModel | undefined {
  return (MODELS_BY_PROVIDER[provider] ?? []).find((model) => model.id === modelId);
}

export function defaultModelFor(provider: AiProviderId): string {
  return MODELS_BY_PROVIDER[provider]?.[0]?.id ?? "";
}

export function hasModel(provider: AiProviderId, modelId: string): boolean {
  return Boolean(getModel(provider, modelId));
}
