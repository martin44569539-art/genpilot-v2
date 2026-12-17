import { OpenAiCompatibleProvider } from "./openai-compatible.js";
import type { AiProviderConfig } from "../core/types.js";
import { GROQ_MODELS } from "../model-catalog/models.js";
import { readProviderApiKey } from "../core/credentials.js";

export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

export class GroqProvider extends OpenAiCompatibleProvider {
  constructor(
    input: AiProviderConfig | string | undefined = undefined,
    options: { models?: typeof GROQ_MODELS; usageLogger?: unknown } = {},
  ) {
    const config: AiProviderConfig =
      typeof input === "string" ? { apiKey: input } : { ...(input ?? {}) };
    if (!config.apiKey) config.apiKey = readProviderApiKey("groq");
    super({
      id: "groq",
      name: "Groq",
      baseUrl: config.baseUrl ?? GROQ_BASE_URL,
      defaultModelId: GROQ_MODELS[0]!.id,
      models: options.models ?? GROQ_MODELS,
      config,
      usageLogger: options.usageLogger as never,
    });
  }
}

export function createGroqProvider(
  input?: AiProviderConfig | string,
  options?: { models?: typeof GROQ_MODELS; usageLogger?: unknown },
): GroqProvider {
  return new GroqProvider(input, options);
}
