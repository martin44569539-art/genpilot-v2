import type { DatabaseClient, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  readNullableString,
  readNullableTimestamp,
  readNumber,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
  updateRow,
} from "./support";
import type { ExecutionJob, JobKind, JobStatus } from "../types/entities";

function toExecutionJob(row: Row): ExecutionJob {
  return {
    id: readString(row, "id"),
    applicationId: readString(row, "application_id"),
    buildRequestId: readNullableString(row, "build_request_id"),
    kind: readString(row, "kind") as JobKind,
    status: readString(row, "status") as JobStatus,
    attempts: readNumber(row, "attempts"),
    maxAttempts: readNumber(row, "max_attempts"),
    scheduledAt: readTimestamp(row, "scheduled_at"),
    startedAt: readNullableTimestamp(row, "started_at"),
    finishedAt: readNullableTimestamp(row, "finished_at"),
    errorCode: readNullableString(row, "error_code"),
    createdBy: readNullableString(row, "created_by"),
    createdAt: readTimestamp(row, "created_at"),
    updatedAt: readTimestamp(row, "updated_at"),
  };
}

export type CreateExecutionJobInput = {
  applicationId: string;
  buildRequestId?: string | null;
  kind: JobKind;
  maxAttempts?: number;
  scheduledAt?: string;
  createdBy?: string | null;
};

export async function createExecutionJob(
  client: DatabaseClient,
  input: CreateExecutionJobInput,
): Promise<DatabaseResult<ExecutionJob>> {
  const values: Row = {
    application_id: input.applicationId,
    build_request_id: input.buildRequestId ?? null,
    kind: input.kind,
    max_attempts: input.maxAttempts ?? 3,
    created_by: input.createdBy ?? null,
  };
  if (input.scheduledAt !== undefined) values.scheduled_at = input.scheduledAt;
  const result = await client.insert("execution_jobs", values);
  if (!result.ok) return result;
  return { ok: true, data: toExecutionJob(result.data) };
}

export async function getExecutionJob(
  client: DatabaseClient,
  jobId: string,
): Promise<DatabaseResult<ExecutionJob | null>> {
  return selectOne(client, "execution_jobs", jobId, toExecutionJob);
}

export async function listExecutionJobs(
  client: DatabaseClient,
  applicationId: string,
): Promise<DatabaseResult<ExecutionJob[]>> {
  return selectMany(
    client,
    "execution_jobs",
    {
      match: { application_id: applicationId },
      orderBy: { column: "created_at", ascending: false },
    },
    toExecutionJob,
  );
}

/** `running` stamps the start; a terminal status stamps the end. */
export async function updateExecutionJobStatus(
  client: DatabaseClient,
  jobId: string,
  status: JobStatus,
  options?: { errorCode?: string | null; now?: string },
): Promise<DatabaseResult<ExecutionJob>> {
  const now = options?.now ?? new Date().toISOString();
  const values: Row = { status };
  if (status === "running") {
    values.started_at = now;
    values.finished_at = null;
  }
  if (status === "succeeded" || status === "failed" || status === "cancelled") {
    values.finished_at = now;
  }
  if (options?.errorCode !== undefined) values.error_code = options.errorCode;
  return updateRow(client, "execution_jobs", { id: jobId }, values, toExecutionJob);
}

export async function deleteExecutionJob(
  client: DatabaseClient,
  jobId: string,
): Promise<DatabaseResult<boolean>> {
  const result = await client.delete("execution_jobs", { id: jobId });
  if (!result.ok) return result;
  return { ok: true, data: result.data.count > 0 };
}
