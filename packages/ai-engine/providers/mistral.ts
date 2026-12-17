import { OpenAiCompatibleProvider, resolveProviderConfig } from "./openai-compatible.js";
import type { AiProviderConfig } from "../core/types.js";
import type { AiUsageLogger } from "../core/usage.js";
import { MISTRAL_MODELS } from "../model-catalog/models.js";
import { defaultModelFor } from "../model-catalog/catalog.js";

export const MISTRAL_BASE_URL = "https://api.mistral.ai/v1";

export type MistralProviderOptions = {
  models?: readonly (typeof MISTRAL_MODELS)[number][];
  usageLogger?: AiUsageLogger;
};

export class MistralProvider extends OpenAiCompatibleProvider {
  constructor(
    input: AiProviderConfig | string | undefined = undefined,
    options: MistralProviderOptions = {},
  ) {
    const config = resolveProviderConfig(input, "mistral");
    super({
      id: "mistral",
      name: "Mistral",
      baseUrl: config.baseUrl ?? MISTRAL_BASE_URL,
      defaultModelId: defaultModelFor("mistral"),
      models: options.models ?? MISTRAL_MODELS,
      config,
      usageLogger: options.usageLogger,
    });
  }
}

export function createMistralProvider(
  input?: AiProviderConfig | string,
  options?: MistralProviderOptions,
): MistralProvider {
  return new MistralProvider(input, options);
}
