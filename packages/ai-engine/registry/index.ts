import type { AiProvider } from "../core/provider.js";
import type { AiProviderConfig, AiProviderId } from "../core/types.js";
import { createProviders } from "../providers/index.js";
import { loadAiCredentials } from "../core/credentials.js";

export type AiProviderRegistryInput =
  readonly AiProvider[] | Partial<Record<AiProviderId, string | AiProviderConfig>>;

function isProviderList(
  value: AiProviderRegistryInput | undefined,
): value is readonly AiProvider[] {
  return Array.isArray(value);
}

export class AiProviderRegistry {
  private providers = new Map<AiProviderId, AiProvider>();

  constructor(initial?: AiProviderRegistryInput) {
    if (isProviderList(initial)) {
      for (const provider of initial) this.register(provider);
    } else {
      for (const provider of createProviders(initial ?? loadAiCredentials())) {
        this.register(provider);
      }
    }
  }

  register(provider: AiProvider): void {
    this.providers.set(provider.id, provider);
  }

  get(provider: AiProviderId): AiProvider | undefined {
    return this.providers.get(provider);
  }

  list(): AiProvider[] {
    return [...this.providers.values()];
  }

  ids(): AiProviderId[] {
    return [...this.providers.keys()];
  }

  configured(): AiProvider[] {
    return this.list().filter((provider) => provider.isConfigured());
  }

  unconfigured(): AiProvider[] {
    return this.list().filter((provider) => !provider.isConfigured());
  }

  status(): Record<AiProviderId, "configured" | "unconfigured"> {
    const result = {} as Record<AiProviderId, "configured" | "unconfigured">;
    for (const provider of this.list()) {
      result[provider.id] = provider.status();
    }
    return result;
  }
}

export function createProviderRegistry(input?: AiProviderRegistryInput): AiProviderRegistry {
  return new AiProviderRegistry(input);
}
