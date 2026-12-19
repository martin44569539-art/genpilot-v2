import type { UsageLimits } from "./types";

export type LimitCheckResult = { allowed: boolean; reason?: string };

export class LimitsManager {
  private readonly counters = new Map<
    string,
    { requests: number; tokens: number; concurrent: number }
  >();

  constructor(private readonly limits: UsageLimits) {}

  private key(applicationId: string, agentId: string): string {
    return `${applicationId}:${agentId}`;
  }

  check(applicationId: string, agentId: string): LimitCheckResult {
    const counter = this.counters.get(this.key(applicationId, agentId)) ?? {
      requests: 0,
      tokens: 0,
      concurrent: 0,
    };
    if (counter.concurrent >= this.limits.maxConcurrency) {
      return { allowed: false, reason: "concurrency_limit" };
    }
    if (counter.requests >= this.limits.maxRequests) {
      return { allowed: false, reason: "request_limit" };
    }
    if (counter.tokens >= this.limits.maxTokens) {
      return { allowed: false, reason: "token_limit" };
    }
    return { allowed: true };
  }

  start(applicationId: string, agentId: string): void {
    const key = this.key(applicationId, agentId);
    const counter = this.counters.get(key) ?? { requests: 0, tokens: 0, concurrent: 0 };
    counter.concurrent += 1;
    counter.requests += 1;
    this.counters.set(key, counter);
  }

  finish(applicationId: string, agentId: string, tokensUsed: number): void {
    const key = this.key(applicationId, agentId);
    const counter = this.counters.get(key);
    if (!counter) return;
    counter.concurrent = Math.max(0, counter.concurrent - 1);
    counter.tokens += tokensUsed;
    this.counters.set(key, counter);
  }

  reset(applicationId: string, agentId: string): void {
    this.counters.delete(this.key(applicationId, agentId));
  }
}
