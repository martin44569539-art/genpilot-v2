import { OpenAiCompatibleProvider } from "./openai-compatible.js";
import type { AiProviderConfig } from "../core/types.js";
import { GEMINI_MODELS } from "../model-catalog/models.js";
import { readProviderApiKey } from "../core/credentials.js";

export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";

export class GeminiProvider extends OpenAiCompatibleProvider {
  constructor(
    input: AiProviderConfig | string | undefined = undefined,
    options: { models?: typeof GEMINI_MODELS; usageLogger?: unknown } = {},
  ) {
    const config: AiProviderConfig =
      typeof input === "string" ? { apiKey: input } : { ...(input ?? {}) };
    if (!config.apiKey) config.apiKey = readProviderApiKey("gemini");
    super({
      id: "gemini",
      name: "Gemini",
      baseUrl: config.baseUrl ?? GEMINI_BASE_URL,
      defaultModelId: GEMINI_MODELS[0]!.id,
      models: options.models ?? GEMINI_MODELS,
      config,
      usageLogger: options.usageLogger as never,
    });
  }
}

export function createGeminiProvider(
  input?: AiProviderConfig | string,
  options?: { models?: typeof GEMINI_MODELS; usageLogger?: unknown },
): GeminiProvider {
  return new GeminiProvider(input, options);
}
