import type {
  AiCompletion,
  AiCompletionRequest,
  AiMessage,
  AiModelSelection,
  AiProviderId,
  AiTask,
} from "../core/types.js";
import type { AiResult } from "../core/result.js";
import { aiError } from "../core/errors.js";
import { AiUsageLogger } from "../core/usage.js";
import { AiProviderRegistry } from "../registry/index.js";
import { selectModel } from "../model-selector/index.js";
import { getPrompt, renderPrompt } from "../prompts/index.js";
import type { PromptVariable } from "../prompts/index.js";
import type { AiPreferencesStore } from "../preferences/index.js";

export type AiTaskInput = {
  task?: AiTask;
  prompt?: string;
  messages?: readonly AiMessage[];
  variables?: Readonly<Record<string, PromptVariable>>;
  templateId?: string;
  provider?: AiProviderId;
  model?: string;
  manual?: { provider: AiProviderId; model: string };
  preferences?: AiPreferencesStore;
  registry?: AiProviderRegistry;
  usageLogger?: AiUsageLogger;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
};

export type AiTaskResult = AiResult<AiCompletion> & {
  selection: AiModelSelection;
  usageRecordId?: string;
  usageLogger?: AiUsageLogger;
};

export async function runAiTask(input: AiTaskInput): Promise<AiTaskResult> {
  const task = input.task ?? "chat";
  const registry = input.registry ?? new AiProviderRegistry();
  const usageLogger = input.usageLogger ?? new AiUsageLogger();

  const selection = selectModel({
    task,
    provider: input.provider,
    model: input.model,
    manual: input.manual,
    preferences: input.preferences,
    configuredProviders: registry.configured().map((provider) => provider.id),
  });

  const request: AiCompletionRequest = {
    model: selection.model,
    messages: input.messages ? [...input.messages] : buildMessages(input),
    maxTokens: input.maxTokens,
    temperature: input.temperature,
    timeoutMs: input.timeoutMs,
    signal: input.signal,
  };

  const provider = registry.get(selection.provider);
  if (!provider) {
    const error = aiError("not_found", `AI provider is not registered: ${selection.provider}.`, {
      provider: selection.provider,
      retryable: false,
    });
    return { ok: false, error, selection, usageLogger };
  }

  const result = await provider.complete(request);
  const record = usageLogger.record({
    provider: selection.provider,
    model: selection.model,
    request,
    response: result.ok ? result.data : undefined,
    error: result.ok ? undefined : result.error,
    success: result.ok,
    latencyMs: result.ok ? result.data.latencyMs : 0,
    task,
  });

  return {
    ...result,
    selection,
    usageRecordId: record.id,
    usageLogger,
  };
}

function buildMessages(input: AiTaskInput): AiMessage[] {
  const template = input.templateId ? getPrompt(input.templateId) : undefined;
  const prompt = template ? renderPrompt(template, input.variables) : (input.prompt ?? "");
  const messages: AiMessage[] = [];
  if (template?.system) messages.push({ role: "system", content: template.system });
  messages.push({ role: "user", content: prompt });
  return messages;
}
