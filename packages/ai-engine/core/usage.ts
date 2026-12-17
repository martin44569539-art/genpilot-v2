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
}
