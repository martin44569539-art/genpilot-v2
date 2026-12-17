import { createGeminiProvider, GeminiProvider } from "./gemini.js";
import { createGroqProvider, GroqProvider } from "./groq.js";
import { createMistralProvider, MistralProvider } from "./mistral.js";
import { createOpenRouterProvider, OpenRouterProvider } from "./openrouter.js";
import type { AiProvider } from "../core/provider.js";
import type { AiProviderConfig, AiProviderId } from "../core/types.js";
import { AI_PROVIDER_IDS } from "../core/types.js";

export {
  createGeminiProvider,
  createGroqProvider,
  createMistralProvider,
  createOpenRouterProvider,
  GeminiProvider,
  GroqProvider,
  MistralProvider,
  OpenRouterProvider,
};

const PROVIDER_FACTORIES: Readonly<
  Record<AiProviderId, (input?: AiProviderConfig | string) => AiProvider>
> = {
  openrouter: (input) => createOpenRouterProvider(input),
  groq: (input) => createGroqProvider(input),
  gemini: (input) => createGeminiProvider(input),
  mistral: (input) => createMistralProvider(input),
};

export function createProviders(
  credentials: Partial<Record<AiProviderId, string | AiProviderConfig>> = {},
): AiProvider[] {
  return AI_PROVIDER_IDS.map((provider) => PROVIDER_FACTORIES[provider](credentials[provider]));
}
