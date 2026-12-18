import {
  AI_PROVIDER_IDS,
  AiProviderRegistry,
  aiError,
  listModels,
  selectModel,
  type AiMessage,
  type AiProviderId,
  type AiStreamEvent,
  type AiTask,
} from "@genpilot/ai-engine";

export type ChatModelOption = {
  id: string;
  displayName: string;
  contextWindow?: number;
  maxOutputTokens?: number;
};

export type ChatProviderOption = {
  id: AiProviderId;
  name: string;
  configured: boolean;
  models: ChatModelOption[];
};

/** Provider and model choices for the UI. No secrets are exposed. */
export function listChatProviders(
  registry: AiProviderRegistry = new AiProviderRegistry(),
): ChatProviderOption[] {
  return AI_PROVIDER_IDS.map((id) => {
    const provider = registry.get(id);
    return {
      id,
      name: provider?.name ?? id,
      configured: provider?.isConfigured() ?? false,
      models: listModels(id).map((model) => ({
        id: model.id,
        displayName: model.displayName,
        contextWindow: model.contextWindow,
        maxOutputTokens: model.maxOutputTokens,
      })),
    };
  });
}

export type StreamChatInput = {
  registry: AiProviderRegistry;
  provider?: AiProviderId;
  model?: string;
  task: AiTask;
  messages: readonly AiMessage[];
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
};

/**
 * Bridges chat to the AI engine. It selects a provider and model through the
 * engine API, then uses the provider's stream when present. It never knows the
 * HTTP shape of a provider.
 */
export async function* streamChatCompletion(input: StreamChatInput): AsyncGenerator<AiStreamEvent> {
  const selection = selectModel({
    task: input.task,
    provider: input.provider,
    model: input.model,
    configuredProviders: input.registry.configured().map((provider) => provider.id),
  });

  const provider = input.registry.get(selection.provider);
  if (!provider) {
    yield {
      type: "error",
      error: aiError("not_found", `AI provider is not registered: ${selection.provider}.`, {
        provider: selection.provider,
      }),
    };
    return;
  }

  const request = {
    model: selection.model,
    messages: input.messages,
    temperature: input.temperature,
    maxTokens: input.maxTokens,
    signal: input.signal,
  };

  if (provider.stream) {
    for await (const event of provider.stream(request)) {
      yield event;
    }
    return;
  }

  const result = await provider.complete(request);
  if (!result.ok) {
    yield { type: "error", error: result.error };
    return;
  }
  if (result.data.content) yield { type: "delta", text: result.data.content };
  yield { type: "done", completion: result.data };
}
