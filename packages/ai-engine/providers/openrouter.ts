import { OpenAiCompatibleProvider } from "./openai-compatible.js";
import type { AiProviderConfig } from "../core/types.js";
import { OPENROUTER_MODELS } from "../model-catalog/models.js";
import { readProviderApiKey } from "../core/credentials.js";

export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

export class OpenRouterProvider extends OpenAiCompatibleProvider {
  constructor(
    input: AiProviderConfig | string | undefined = undefined,
    options: { models?: typeof OPENROUTER_MODELS; usageLogger?: unknown } = {},
  ) {
    const config: AiProviderConfig =
      typeof input === "string" ? { apiKey: input } : { ...(input ?? {}) };
    if (!config.apiKey) config.apiKey = readProviderApiKey("openrouter");
    super({
      id: "openrouter",
      name: "OpenRouter",
      baseUrl: config.baseUrl ?? OPENROUTER_BASE_URL,
      defaultModelId: OPENROUTER_MODELS[0]!.id,
      models: options.models ?? OPENROUTER_MODELS,
      config,
      extraHeaders: {
        "HTTP-Referer": config.siteUrl ?? "https://genpilot.local",
        "X-Title": config.appTitle ?? "GenPilot",
      },
      usageLogger: options.usageLogger as never,
    });
  }
}

export function createOpenRouterProvider(
  input?: AiProviderConfig | string,
  options?: { models?: typeof OPENROUTER_MODELS; usageLogger?: unknown },
): OpenRouterProvider {
  return new OpenRouterProvider(input, options);
}
