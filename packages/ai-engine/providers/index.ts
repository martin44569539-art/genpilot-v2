import { createGeminiProvider, GeminiProvider } from "./gemini";
import { createGroqProvider, GroqProvider } from "./groq";
import { createMistralProvider, MistralProvider } from "./mistral";
import { createOpenRouterProvider, OpenRouterProvider } from "./openrouter";
import type { AiProvider } from "../core/provider";
import type { AiProviderConfig, AiProviderId } from "../core/types";
import { AI_PROVIDER_IDS } from "../core/types";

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
