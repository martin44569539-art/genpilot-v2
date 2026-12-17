import { redactSecret } from "@genpilot/security";
import type { AiProviderId } from "./types.js";

export const AI_API_KEY_ENV_NAMES: Readonly<Record<AiProviderId, readonly string[]>> = {
  openrouter: ["OPENROUTER_API_KEY", "AI_OPENROUTER_API_KEY"],
  groq: ["GROQ_API_KEY", "AI_GROQ_API_KEY"],
  gemini: ["GEMINI_API_KEY", "GOOGLE_API_KEY", "GOOGLE_GENAI_API_KEY", "AI_GEMINI_API_KEY"],
  mistral: ["MISTRAL_API_KEY", "AI_MISTRAL_API_KEY"],
};

export type AiCredentialSource = Readonly<Record<string, string | undefined>>;

export function readProviderApiKey(
  provider: AiProviderId,
  source: AiCredentialSource = process.env,
): string | undefined {
  for (const name of AI_API_KEY_ENV_NAMES[provider]) {
    const value = source[name]?.trim();
    if (value) return value;
  }
  return undefined;
}

export function loadAiCredentials(
  source: AiCredentialSource = process.env,
): Readonly<Record<AiProviderId, string | undefined>> {
  return {
    openrouter: readProviderApiKey("openrouter", source),
    groq: readProviderApiKey("groq", source),
    gemini: readProviderApiKey("gemini", source),
    mistral: readProviderApiKey("mistral", source),
  };
}

export function redactAiApiKey(value: string | undefined): string {
  return redactSecret(value);
}

export function isProviderConfiguredByCredentials(
  provider: AiProviderId,
  source: AiCredentialSource = process.env,
): boolean {
  return Boolean(readProviderApiKey(provider, source));
}
