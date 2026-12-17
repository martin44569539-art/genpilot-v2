import type { AiCompletion, AiCompletionRequest, AiProviderId } from "./types.js";
import type { AiError } from "./errors.js";

export type AiUsageRecord = {
  id: string;
  provider: AiProviderId;
  model: string;
  task?: string;
  request: AiCompletionRequest;
  response?: AiCompletion;
  error?: AiError;
  success: boolean;
  latencyMs: number;
  createdAt: string;
};

export type AiUsageSummary = {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  byProvider: Readonly<Record<string, { requests: number; tokens: number }>>;
  byModel: Readonly<Record<string, { requests: number; tokens: number }>>;
};

export class AiUsageLogger {
  private records: AiUsageRecord[] = [];

  record(record: Omit<AiUsageRecord, "id" | "createdAt"> & { createdAt?: string }): AiUsageRecord {
    const entry: AiUsageRecord = {
      id: `${Date.now()}-${this.records.length + 1}`,
      createdAt: record.createdAt ?? new Date().toISOString(),
      ...record,
    };
    this.records.push(entry);
    return entry;
  }

  list(): readonly AiUsageRecord[] {
    return [...this.records];
  }

  clear(): void {
    this.records = [];
  }

  size(): number {
    return this.records.length;
  }

  summarize(): AiUsageSummary {
    const byProvider: Record<string, { requests: number; tokens: number }> = {};
    const byModel: Record<string, { requests: number; tokens: number }> = {};
    let successfulRequests = 0;
    let failedRequests = 0;
    let totalTokens = 0;
    let promptTokens = 0;
    let completionTokens = 0;

    for (const record of this.records) {
      const tokens = record.response?.usage.totalTokens ?? 0;
      const prompt = record.response?.usage.promptTokens ?? 0;
      const completion = record.response?.usage.completionTokens ?? 0;
      totalTokens += tokens;
      promptTokens += prompt;
      completionTokens += completion;
      if (record.success) successfulRequests += 1;
      else failedRequests += 1;

      const providerEntry = byProvider[record.provider] ?? { requests: 0, tokens: 0 };
      providerEntry.requests += 1;
      providerEntry.tokens += tokens;
      byProvider[record.provider] = providerEntry;

      const modelEntry = byModel[record.model] ?? { requests: 0, tokens: 0 };
      modelEntry.requests += 1;
      modelEntry.tokens += tokens;
      byModel[record.model] = modelEntry;
    }

    return {
      totalRequests: this.records.length,
      successfulRequests,
      failedRequests,
      totalTokens,
      promptTokens,
      completionTokens,
      byProvider,
      byModel,
    };
  }
}

export function createUsageLogger(): AiUsageLogger {
  return new AiUsageLogger();
}
