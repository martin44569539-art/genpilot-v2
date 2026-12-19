import type { DatabaseClient, JobKind } from "@genpilot/database";
import { createExecutionJob, updateExecutionJobStatus } from "@genpilot/database";
import type { RuntimeJob } from "./types";

export type BuildRunnerOptions = {
  maxAttempts?: number;
  resourceLimits?: { timeoutMs: number };
};

export class BuildRunner {
  private readonly client: DatabaseClient;
  private readonly jobs = new Map<string, RuntimeJob>();

  constructor(client: DatabaseClient) {
    this.client = client;
  }

  async enqueue(applicationId: string, kind: JobKind): Promise<RuntimeJob> {
    const created = await createExecutionJob(this.client, {
      applicationId,
      kind,
      maxAttempts: 3,
    });
    if (!created.ok) throw new Error(created.error.message);
    const job: RuntimeJob = {
      id: created.data.id,
      applicationId,
      kind,
      state: "queued",
      attempts: 0,
      maxAttempts: created.data.maxAttempts,
      errorCode: null,
      createdAt: created.data.createdAt,
      startedAt: null,
      finishedAt: null,
    };
    this.jobs.set(job.id, job);
    return job;
  }

  async run(
    jobId: string,
    task: () => Promise<{ ok: boolean; errors?: string[] }>,
  ): Promise<RuntimeJob> {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error("Unknown job");
    if (job.state === "cancelled") return job;
    job.state = "running";
    job.attempts += 1;
    job.startedAt = new Date().toISOString();
    await updateExecutionJobStatus(this.client, jobId, "running");
    try {
      const result = await task();
      if (result.ok) {
        job.state = "succeeded";
        await updateExecutionJobStatus(this.client, jobId, "succeeded");
      } else {
        job.state = "failed";
        job.errorCode = "BUILD_FAILED";
        await updateExecutionJobStatus(this.client, jobId, "failed", { errorCode: "BUILD_FAILED" });
      }
    } catch (error) {
      job.state = "failed";
      job.errorCode = error instanceof Error ? error.message : "UNKNOWN";
      await updateExecutionJobStatus(this.client, jobId, "failed", { errorCode: job.errorCode });
    }
    job.finishedAt = new Date().toISOString();
    return job;
  }

  cancel(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job) return false;
    if (job.state === "running") return false;
    job.state = "cancelled";
    return true;
  }

  get(jobId: string): RuntimeJob | null {
    return this.jobs.get(jobId) ?? null;
  }

  list(applicationId: string): RuntimeJob[] {
    return [...this.jobs.values()].filter((job) => job.applicationId === applicationId);
  }
}
