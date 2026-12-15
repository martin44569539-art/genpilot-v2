import type { DatabaseClient, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  deleteRow,
  readNullableString,
  readNullableTimestamp,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
  updateRow,
} from "./support";
import type { Deployment, DeploymentEnvironment, DeploymentStatus } from "../types/entities";

function toDeployment(row: Row): Deployment {
  return {
    id: readString(row, "id"),
    applicationId: readString(row, "application_id"),
    artifactId: readNullableString(row, "artifact_id"),
    environment: readString(row, "environment") as DeploymentEnvironment,
    status: readString(row, "status") as DeploymentStatus,
    version: readString(row, "version"),
    url: readNullableString(row, "url"),
    deployedBy: readNullableString(row, "deployed_by"),
    startedAt: readTimestamp(row, "started_at"),
    finishedAt: readNullableTimestamp(row, "finished_at"),
    createdAt: readTimestamp(row, "created_at"),
    updatedAt: readTimestamp(row, "updated_at"),
  };
}

export type CreateDeploymentInput = {
  applicationId: string;
  environment: DeploymentEnvironment;
  version: string;
  artifactId?: string | null;
  url?: string | null;
  deployedBy?: string | null;
};

export async function createDeployment(
  client: DatabaseClient,
  input: CreateDeploymentInput,
): Promise<DatabaseResult<Deployment>> {
  const result = await client.insert("deployments", {
    application_id: input.applicationId,
    artifact_id: input.artifactId ?? null,
    environment: input.environment,
    version: input.version,
    url: input.url ?? null,
    deployed_by: input.deployedBy ?? null,
  });
  if (!result.ok) return result;
  return { ok: true, data: toDeployment(result.data) };
}

export async function getDeployment(
  client: DatabaseClient,
  deploymentId: string,
): Promise<DatabaseResult<Deployment | null>> {
  return selectOne(client, "deployments", deploymentId, toDeployment);
}

export async function listDeployments(
  client: DatabaseClient,
  applicationId: string,
): Promise<DatabaseResult<Deployment[]>> {
  return selectMany(
    client,
    "deployments",
    {
      match: { application_id: applicationId },
      orderBy: { column: "created_at", ascending: false },
    },
    toDeployment,
  );
}

/** `live`, `failed` and `rolled_back` close the deployment with an end time. */
export async function updateDeploymentStatus(
  client: DatabaseClient,
  deploymentId: string,
  status: DeploymentStatus,
  options?: { url?: string | null; now?: string },
): Promise<DatabaseResult<Deployment>> {
  const values: Row = { status };
  if (status === "live" || status === "failed" || status === "rolled_back") {
    values.finished_at = options?.now ?? new Date().toISOString();
  }
  if (options?.url !== undefined) values.url = options.url;
  return updateRow(client, "deployments", { id: deploymentId }, values, toDeployment);
}

export async function deleteDeployment(
  client: DatabaseClient,
  deploymentId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "deployments", { id: deploymentId });
}
