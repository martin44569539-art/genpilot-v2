import type {
  AiCompletion,
  AiCompletionRequest,
  AiMessage,
  AiModelSelection,
  AiProviderId,
  AiTask,
} from "../core/types.js";
import type { AiResult } from "../core/result.js";
import type { AiUsageLogger } from "../core/usage.js";
import { createUsageLogger } from "../core/usage.js";
import { AiProviderRegistry } from "../registry/index.js";
import { selectModel } from "../model-selector/index.js";
import { getPrompt, renderPrompt } from "../prompts/index.js";
import type { AiPreferencesStore } from "../preferences/index.js";

export type AiTaskInput = {
  task?: AiTask;
  prompt?: string;
  messages?: readonly AiMessage[];
  variables?: Readonly<Record<string, string | number | boolean>>;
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
  const preferences = input.preferences;
  const usageLogger = input.usageLogger ?? createUsageLogger();

  const selection = selectModel({
    task,
    provider: input.provider,
    model: input.model,
    manual: input.manual,
    preferences,
    configuredProviders: registry.configured().map((provider) => provider.id),
    availableProviders: registry.ids(),
  });

  const messages = input.messages ? [...input.messages] : buildMessages(input);

  const request: AiCompletionRequest = {
    model: selection.model,
    messages,
    maxTokens: input.maxTokens,
    temperature: input.temperature,
    timeoutMs: input.timeoutMs,
    signal: input.signal,
  };

  const provider = registry.get(selection.provider);
  if (!provider) {
    const error = {
      code: "not_found" as const,
      message: `AI provider is not registered: ${selection.provider}.`,
      provider: selection.provider,
      retryable: false,
    };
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

export const orchestrate = runAiTask;
export const runAiCompletion = runAiTask;

function buildMessages(input: AiTaskInput): AiMessage[] {
  const variables = input.variables ?? {};
  const template = input.templateId ? getPrompt(input.templateId) : undefined;
  const prompt = template ? renderPrompt(template, variables) : (input.prompt ?? "");

  const messages: AiMessage[] = [];
  if (input.templateId) {
    const template = getPrompt(input.templateId);
    if (template?.system) messages.push({ role: "system", content: template.system });
  }
  messages.push({ role: "user", content: prompt });
  return messages;
}
