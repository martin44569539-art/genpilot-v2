import { OpenAiCompatibleProvider, resolveProviderConfig } from "./openai-compatible.js";
import type { AiProviderConfig } from "../core/types.js";
import type { AiUsageLogger } from "../core/usage.js";
import { GEMINI_MODELS } from "../model-catalog/models.js";
import { defaultModelFor } from "../model-catalog/catalog.js";

export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";

export type GeminiProviderOptions = {
  models?: readonly (typeof GEMINI_MODELS)[number][];
  usageLogger?: AiUsageLogger;
};

export class GeminiProvider extends OpenAiCompatibleProvider {
  constructor(
    input: AiProviderConfig | string | undefined = undefined,
    options: GeminiProviderOptions = {},
  ) {
    const config = resolveProviderConfig(input, "gemini");
    super({
      id: "gemini",
      name: "Gemini",
      baseUrl: config.baseUrl ?? GEMINI_BASE_URL,
      defaultModelId: defaultModelFor("gemini"),
      models: options.models ?? GEMINI_MODELS,
      config,
      usageLogger: options.usageLogger,
    });
  }
}

export function createGeminiProvider(
  input?: AiProviderConfig | string,
  options?: GeminiProviderOptions,
): GeminiProvider {
  return new GeminiProvider(input, options);
}
