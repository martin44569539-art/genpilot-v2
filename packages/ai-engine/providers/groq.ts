import { OpenAiCompatibleProvider, resolveProviderConfig } from "./openai-compatible.js";
import type { AiProviderConfig } from "../core/types.js";
import type { AiUsageLogger } from "../core/usage.js";
import { GROQ_MODELS } from "../model-catalog/models.js";
import { defaultModelFor } from "../model-catalog/catalog.js";

export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

export type GroqProviderOptions = {
  models?: readonly (typeof GROQ_MODELS)[number][];
  usageLogger?: AiUsageLogger;
};

export class GroqProvider extends OpenAiCompatibleProvider {
  constructor(
    input: AiProviderConfig | string | undefined = undefined,
    options: GroqProviderOptions = {},
  ) {
    const config = resolveProviderConfig(input, "groq");
    super({
      id: "groq",
      name: "Groq",
      baseUrl: config.baseUrl ?? GROQ_BASE_URL,
      defaultModelId: defaultModelFor("groq"),
      models: options.models ?? GROQ_MODELS,
      config,
      usageLogger: options.usageLogger,
    });
  }
}

export function createGroqProvider(
  input?: AiProviderConfig | string,
  options?: GroqProviderOptions,
): GroqProvider {
  return new GroqProvider(input, options);
}
