import type { DatabaseClient, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  deleteRow,
  readNullableString,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
  updateRow,
} from "./support";
import type { BuildRequest, BuildRequestStatus } from "../types/entities";

function toBuildRequest(row: Row): BuildRequest {
  return {
    id: readString(row, "id"),
    projectId: readString(row, "project_id"),
    applicationId: readNullableString(row, "application_id"),
    conversationId: readNullableString(row, "conversation_id"),
    prompt: readString(row, "prompt"),
    status: readString(row, "status") as BuildRequestStatus,
    requestedBy: readString(row, "requested_by"),
    createdAt: readTimestamp(row, "created_at"),
    updatedAt: readTimestamp(row, "updated_at"),
  };
}

export type CreateBuildRequestInput = {
  projectId: string;
  applicationId?: string | null;
  conversationId?: string | null;
  prompt: string;
  requestedBy: string;
};

export async function createBuildRequest(
  client: DatabaseClient,
  input: CreateBuildRequestInput,
): Promise<DatabaseResult<BuildRequest>> {
  const result = await client.insert("build_requests", {
    project_id: input.projectId,
    application_id: input.applicationId ?? null,
    conversation_id: input.conversationId ?? null,
    prompt: input.prompt,
    requested_by: input.requestedBy,
  });
  if (!result.ok) return result;
  return { ok: true, data: toBuildRequest(result.data) };
}

export async function getBuildRequest(
  client: DatabaseClient,
  buildRequestId: string,
): Promise<DatabaseResult<BuildRequest | null>> {
  return selectOne(client, "build_requests", buildRequestId, toBuildRequest);
}

export async function listBuildRequests(
  client: DatabaseClient,
  applicationId: string,
): Promise<DatabaseResult<BuildRequest[]>> {
  return selectMany(
    client,
    "build_requests",
    {
      match: { application_id: applicationId },
      orderBy: { column: "created_at", ascending: false },
    },
    toBuildRequest,
  );
}

export async function updateBuildRequestStatus(
  client: DatabaseClient,
  buildRequestId: string,
  status: BuildRequestStatus,
): Promise<DatabaseResult<BuildRequest>> {
  return updateRow(client, "build_requests", { id: buildRequestId }, { status }, toBuildRequest);
}

export async function deleteBuildRequest(
  client: DatabaseClient,
  buildRequestId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "build_requests", { id: buildRequestId });
}
