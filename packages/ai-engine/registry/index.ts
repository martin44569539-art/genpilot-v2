import type { AiProvider } from "../core/provider.js";
import type { AiCompletionRequest, AiProviderConfig, AiProviderId } from "../core/types.js";
import { createProviders } from "../providers/index.js";
import { loadAiCredentials } from "../core/credentials.js";
import { createPreferencesStore } from "../preferences/index.js";
import { createUsageLogger } from "../core/usage.js";
import { aiError } from "../core/errors.js";
import { aiFailure } from "../core/result.js";

export class AiProviderRegistry {
  private providers = new Map<AiProviderId, AiProvider>();

  constructor(initial?: readonly AiProvider[] | Partial<Record<AiProviderId, string>>) {
    if (Array.isArray(initial)) {
      for (const provider of initial) this.register(provider);
    } else if (initial) {
      for (const provider of createProviders(initial as Partial<Record<AiProviderId, string>>)) {
        this.register(provider);
      }
    } else {
      for (const provider of createProviders(loadAiCredentials())) {
        this.register(provider);
      }
    }
  }

  register(provider: AiProvider): void {
    this.providers.set(provider.id, provider);
  }

  unregister(provider: AiProviderId): void {
    this.providers.delete(provider);
  }

  get(provider: AiProviderId): AiProvider | undefined {
    return this.providers.get(provider);
  }

  getProvider(provider: AiProviderId): AiProvider | undefined {
    return this.get(provider);
  }

  provider(provider: AiProviderId): AiProvider | undefined {
    return this.get(provider);
  }

  listProviders(): AiProvider[] {
    return this.list();
  }

  has(provider: AiProviderId): boolean {
    return this.providers.has(provider);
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

  async complete(
    request: AiCompletionRequest & { provider?: AiProviderId; model?: string },
  ): Promise<ReturnType<AiProvider["complete"]>> {
    const providerId = request.provider;
    if (providerId) {
      const provider = this.get(providerId);
      if (!provider) {
        return aiFailure(
          aiError("not_found", `Unknown AI provider: ${providerId}.`, {
            provider: providerId,
            retryable: false,
          }),
        ) as never;
      }
      return provider.complete(request);
    }

    const configured = this.configured();
    if (configured.length === 0) {
      return aiFailure(
        aiError("unconfigured", "No AI provider is configured.", { retryable: false }),
      ) as never;
    }
    return configured[0]!.complete(request);
  }

  async testAll(): Promise<
    Record<AiProviderId, Awaited<ReturnType<AiProvider["testConnection"]>>>
  > {
    const result = {} as Record<AiProviderId, Awaited<ReturnType<AiProvider["testConnection"]>>>;
    for (const provider of this.list()) {
      result[provider.id] = await provider.testConnection();
    }
    return result;
  }

  status(): Record<AiProviderId, "configured" | "unconfigured"> {
    const result = {} as Record<AiProviderId, "configured" | "unconfigured">;
    for (const provider of this.list()) {
      result[provider.id] = provider.status();
    }
    return result;
  }
}

export function createProviderRegistry(
  input?:
    | readonly AiProvider[]
    | Partial<Record<AiProviderId, string | AiProviderConfig>>
    | Record<string, unknown>,
): AiProviderRegistry {
  if (Array.isArray(input)) return new AiProviderRegistry(input);
  if (input && typeof input === "object" && "providers" in input) {
    return new AiProviderRegistry((input as { providers: readonly AiProvider[] }).providers);
  }
  return new AiProviderRegistry(input as Partial<Record<AiProviderId, string>> | undefined);
}

export function createRegistry(
  input?:
    | readonly AiProvider[]
    | Partial<Record<AiProviderId, string | AiProviderConfig>>
    | Record<string, unknown>,
): AiProviderRegistry {
  return createProviderRegistry(input);
}

export function getProvider(
  registry: AiProviderRegistry,
  id: AiProviderId,
): AiProvider | undefined {
  return registry.get(id);
}

export type AiEngine = {
  registry: AiProviderRegistry;
  providers: AiProvider[];
  preferences: ReturnType<typeof createPreferencesStore>;
  usageLogger: ReturnType<typeof createUsageLogger>;
};

export function createAiEngine(
  input?: readonly AiProvider[] | Partial<Record<AiProviderId, string>> | Record<string, unknown>,
): AiEngine {
  const registry = createProviderRegistry(input);
  return {
    registry,
    providers: registry.list(),
    preferences: createPreferencesStore(),
    usageLogger: createUsageLogger(),
  };
}
