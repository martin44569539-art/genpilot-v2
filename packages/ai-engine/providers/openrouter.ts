import { OpenAiCompatibleProvider, resolveProviderConfig } from "./openai-compatible.js";
import type { AiProviderConfig } from "../core/types.js";
import type { AiUsageLogger } from "../core/usage.js";
import { OPENROUTER_MODELS } from "../model-catalog/models.js";
import { defaultModelFor } from "../model-catalog/catalog.js";

export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

export type OpenRouterProviderOptions = {
  models?: readonly (typeof OPENROUTER_MODELS)[number][];
  usageLogger?: AiUsageLogger;
};

export class OpenRouterProvider extends OpenAiCompatibleProvider {
  constructor(
    input: AiProviderConfig | string | undefined = undefined,
    options: OpenRouterProviderOptions = {},
  ) {
    const config = resolveProviderConfig(input, "openrouter");
    super({
      id: "openrouter",
      name: "OpenRouter",
      baseUrl: config.baseUrl ?? OPENROUTER_BASE_URL,
      defaultModelId: defaultModelFor("openrouter"),
      models: options.models ?? OPENROUTER_MODELS,
      config,
      extraHeaders: {
        "HTTP-Referer": config.siteUrl ?? "https://genpilot.local",
        "X-Title": config.appTitle ?? "GenPilot",
      },
      usageLogger: options.usageLogger,
    });
  }
}

export function createOpenRouterProvider(
  input?: AiProviderConfig | string,
  options?: OpenRouterProviderOptions,
): OpenRouterProvider {
  return new OpenRouterProvider(input, options);
}
