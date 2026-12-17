import { aiError } from "../core/errors.js";
import { aiFailure, aiSuccess } from "../core/result.js";
import type { AiResult } from "../core/result.js";
import type {
  AiCompletion,
  AiCompletionRequest,
  AiModel,
  AiProviderConfig,
  AiProviderId,
} from "../core/types.js";
import type { AiProvider } from "../core/provider.js";
import type { AiUsageLogger } from "../core/usage.js";

export type OpenAiCompatibleProviderOptions = {
  id: AiProviderId;
  name: string;
  baseUrl: string;
  defaultModelId: string;
  models: readonly AiModel[];
  config: AiProviderConfig;
  extraHeaders?: Readonly<Record<string, string>>;
  path?: string;
  usageLogger?: AiUsageLogger;
};

export class OpenAiCompatibleProvider implements AiProvider {
  readonly id: OpenAiCompatibleProviderOptions["id"];
  readonly name: string;
  readonly config: AiProviderConfig;
  private readonly baseUrl: string;
  private readonly defaultModelId: string;
  private readonly models: readonly AiModel[];
  private readonly extraHeaders: Readonly<Record<string, string>>;
  private readonly path: string;
  private readonly usageLogger?: AiUsageLogger;

  constructor(options: OpenAiCompatibleProviderOptions) {
    this.id = options.id;
    this.name = options.name;
    this.config = options.config;
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.defaultModelId = options.defaultModelId;
    this.models = options.models;
    this.extraHeaders = options.extraHeaders ?? {};
    this.path = options.path ?? "/chat/completions";
    this.usageLogger = options.usageLogger;
  }

  isConfigured(): boolean {
    return Boolean(this.config.apiKey?.trim());
  }

  status(): "configured" | "unconfigured" {
    return this.isConfigured() ? "configured" : "unconfigured";
  }

  defaultModel(): string {
    return this.defaultModelId;
  }

  listModels(): readonly AiModel[] {
    return this.models;
  }

  async complete(request: AiCompletionRequest): Promise<AiResult<AiCompletion>> {
    const startedAt = Date.now();
    const messages =
      request.messages && request.messages.length > 0
        ? request.messages
        : request.prompt
          ? [{ role: "user" as const, content: request.prompt }]
          : [];
    const maxTokens = request.maxTokens ?? request.maxOutputTokens;
    const timeoutMs = request.timeoutMs ?? request.timeout;
    const model = request.model?.trim() || this.defaultModelId;

    if (!this.isConfigured()) {
      const error = aiError("unconfigured", `${this.name} is not configured: missing API key.`, {
        provider: this.id,
        retryable: false,
      });
      this.recordUsage(request, model, undefined, error, Date.now() - startedAt);
      return aiFailure(error);
    }

    if (!messages || messages.length === 0) {
      const error = aiError("invalid_request", "At least one message is required.", {
        provider: this.id,
        retryable: false,
      });
      this.recordUsage(request, model, undefined, error, Date.now() - startedAt);
      return aiFailure(error);
    }

    if (maxTokens !== undefined && (!Number.isFinite(maxTokens) || maxTokens <= 0)) {
      const error = aiError("invalid_request", "maxTokens must be a positive number.", {
        provider: this.id,
        retryable: false,
      });
      this.recordUsage(request, model, undefined, error, Date.now() - startedAt);
      return aiFailure(error);
    }

    const modelInfo = this.models.find((item) => item.id === model);
    if (modelInfo?.maxOutputTokens && maxTokens && maxTokens > modelInfo.maxOutputTokens) {
      const error = aiError(
        "output_limit",
        `maxTokens (${maxTokens}) exceeds the model limit (${modelInfo.maxOutputTokens}).`,
        {
          provider: this.id,
          retryable: false,
          details: { maxOutputTokens: modelInfo.maxOutputTokens },
        },
      );
      this.recordUsage(request, model, undefined, error, Date.now() - startedAt);
      return aiFailure(error);
    }

    const resolvedTimeoutMs = timeoutMs ?? this.config.timeoutMs ?? 30000;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), resolvedTimeoutMs);

    const externalSignal = request.signal;
    const onAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) controller.abort();
      else externalSignal.addEventListener("abort", onAbort, { once: true });
    }

    let abortedByTimeout = false;
    const timeoutHandle = setTimeout(() => {
      abortedByTimeout = true;
    }, resolvedTimeoutMs);

    try {
      const payload: Record<string, unknown> = {
        model,
        messages: messages.map((message) => ({
          role: message.role,
          content: message.content,
          ...(message.name ? { name: message.name } : {}),
        })),
        stream: false,
      };
      if (request.temperature !== undefined) payload.temperature = request.temperature;
      if (request.topP !== undefined) payload.top_p = request.topP;
      if (maxTokens !== undefined) payload.max_tokens = maxTokens;

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.apiKey}`,
        ...this.extraHeaders,
        ...(this.config.headers ?? {}),
      };

      const response = await fetch(`${this.baseUrl}${this.path}`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const latencyMs = Date.now() - startedAt;
      const rawText = await response.text();
      let raw: unknown = null;
      try {
        raw = rawText ? JSON.parse(rawText) : null;
      } catch {
        raw = rawText;
      }

      if (!response.ok) {
        const providerMessage =
          typeof raw === "object" && raw !== null
            ? String((raw as { error?: { message?: unknown } }).error?.message ?? "")
            : "";
        const error = this.mapHttpError(response.status, providerMessage);
        this.recordUsage(request, model, undefined, error, latencyMs);
        return aiFailure(error);
      }

      const data = raw as {
        choices?: Array<{
          message?: { content?: unknown };
          finish_reason?: string;
        }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
      };

      const choice = data?.choices?.[0];
      if (!choice) {
        const error = aiError("parse_error", `${this.name} returned no choices.`, {
          provider: this.id,
          retryable: true,
        });
        this.recordUsage(request, model, undefined, error, latencyMs);
        return aiFailure(error);
      }

      const content = typeof choice.message?.content === "string" ? choice.message.content : "";
      const completion: AiCompletion = {
        provider: this.id,
        model,
        content,
        usage: {
          promptTokens: data.usage?.prompt_tokens ?? 0,
          completionTokens: data.usage?.completion_tokens ?? 0,
          totalTokens: data.usage?.total_tokens ?? 0,
        },
        finishReason: this.mapFinishReason(choice.finish_reason),
        latencyMs,
        createdAt: new Date().toISOString(),
        raw,
      };

      this.recordUsage(request, model, completion, undefined, latencyMs);
      return aiSuccess(completion);
    } catch (error) {
      const latencyMs = Date.now() - startedAt;
      const aborted = controller.signal.aborted;
      const isTimeout = abortedByTimeout || (aborted && !externalSignal?.aborted);
      const aiErr = isTimeout
        ? aiError("timeout", `${this.name} request timed out after ${resolvedTimeoutMs} ms.`, {
            provider: this.id,
            retryable: true,
          })
        : externalSignal?.aborted
          ? aiError("aborted", `${this.name} request was aborted.`, {
              provider: this.id,
              retryable: false,
            })
          : aiError("network", `${this.name} request failed: ${errorMessage(error)}`, {
              provider: this.id,
              retryable: true,
            });

      this.recordUsage(request, model, undefined, aiErr, latencyMs);
      return aiFailure(aiErr);
    } finally {
      clearTimeout(timer);
      clearTimeout(timeoutHandle);
      if (externalSignal) externalSignal.removeEventListener("abort", onAbort);
    }
  }

  async testConnection(): Promise<AiResult<{ ok: true; latencyMs: number }>> {
    const startedAt = Date.now();
    const result = await this.complete({
      messages: [{ role: "user", content: "ping" }],
      maxTokens: 1,
      timeoutMs: this.config.timeoutMs ?? 10000,
    });
    if (!result.ok) return aiFailure(result.error) as never;
    return aiSuccess({ ok: true, latencyMs: Date.now() - startedAt });
  }

  async chat(request: AiCompletionRequest): Promise<AiResult<AiCompletion>> {
    return this.complete(request);
  }

  async generate(request: AiCompletionRequest): Promise<AiResult<AiCompletion>> {
    return this.complete(request);
  }

  async run(request: AiCompletionRequest): Promise<AiResult<AiCompletion>> {
    return this.complete(request);
  }

  async test(): Promise<AiResult<{ ok: true; latencyMs: number }>> {
    return this.testConnection();
  }

  async healthCheck(): Promise<AiResult<{ ok: true; latencyMs: number }>> {
    return this.testConnection();
  }

  async ping(): Promise<AiResult<{ ok: true; latencyMs: number }>> {
    return this.testConnection();
  }

  private mapHttpError(status: number, providerMessage: string): ReturnType<typeof aiError> {
    const message = providerMessage || `${this.name} request failed with status ${status}.`;
    if (status === 401)
      return aiError("unauthorized", message, { provider: this.id, status, retryable: false });
    if (status === 403)
      return aiError("forbidden", message, { provider: this.id, status, retryable: false });
    if (status === 404)
      return aiError("not_found", message, { provider: this.id, status, retryable: false });
    if (status === 429)
      return aiError("rate_limited", message, { provider: this.id, status, retryable: true });
    if (status >= 400 && status < 500)
      return aiError("invalid_request", message, { provider: this.id, status, retryable: false });
    return aiError("provider_error", message, { provider: this.id, status, retryable: true });
  }

  private mapFinishReason(reason: string | undefined): AiCompletion["finishReason"] {
    switch (reason) {
      case "stop":
        return "stop";
      case "length":
        return "length";
      case "content_filter":
        return "content_filter";
      case "tool_calls":
        return "tool_calls";
      default:
        return reason ? "unknown" : "stop";
    }
  }

  private recordUsage(
    request: AiCompletionRequest,
    model: string,
    response: AiCompletion | undefined,
    error: ReturnType<typeof aiError> | undefined,
    latencyMs: number,
  ): void {
    this.usageLogger?.record({
      provider: this.id,
      model,
      request,
      response,
      error,
      success: !error,
      latencyMs,
    });
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
