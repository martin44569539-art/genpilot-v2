import { OpenAiCompatibleProvider } from "./openai-compatible.js";
import type { AiProviderConfig } from "../core/types.js";
import { MISTRAL_MODELS } from "../model-catalog/models.js";
import { readProviderApiKey } from "../core/credentials.js";

export const MISTRAL_BASE_URL = "https://api.mistral.ai/v1";

export class MistralProvider extends OpenAiCompatibleProvider {
  constructor(
    input: AiProviderConfig | string | undefined = undefined,
    options: { models?: typeof MISTRAL_MODELS; usageLogger?: unknown } = {},
  ) {
    const config: AiProviderConfig =
      typeof input === "string" ? { apiKey: input } : { ...(input ?? {}) };
    if (!config.apiKey) config.apiKey = readProviderApiKey("mistral");
    super({
      id: "mistral",
      name: "Mistral",
      baseUrl: config.baseUrl ?? MISTRAL_BASE_URL,
      defaultModelId: MISTRAL_MODELS[0]!.id,
      models: options.models ?? MISTRAL_MODELS,
      config,
      usageLogger: options.usageLogger as never,
    });
  }
}

export function createMistralProvider(
  input?: AiProviderConfig | string,
  options?: { models?: typeof MISTRAL_MODELS; usageLogger?: unknown },
): MistralProvider {
  return new MistralProvider(input, options);
}
