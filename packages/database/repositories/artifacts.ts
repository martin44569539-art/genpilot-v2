import type { DatabaseClient, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  deleteRow,
  readNullableString,
  readNumber,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
} from "./support";
import type { Artifact, ArtifactKind } from "../types/entities";

function toArtifact(row: Row): Artifact {
  return {
    id: readString(row, "id"),
    applicationId: readString(row, "application_id"),
    buildRequestId: readNullableString(row, "build_request_id"),
    kind: readString(row, "kind") as ArtifactKind,
    name: readString(row, "name"),
    storagePath: readString(row, "storage_path"),
    mimeType: readString(row, "mime_type"),
    sizeBytes: readNumber(row, "size_bytes"),
    checksum: readNullableString(row, "checksum"),
    createdBy: readNullableString(row, "created_by"),
    createdAt: readTimestamp(row, "created_at"),
  };
}

export type CreateArtifactInput = {
  applicationId: string;
  buildRequestId?: string | null;
  kind: ArtifactKind;
  name: string;
  storagePath: string;
  mimeType?: string;
  sizeBytes?: number;
  checksum?: string | null;
  createdBy?: string | null;
};

export async function createArtifact(
  client: DatabaseClient,
  input: CreateArtifactInput,
): Promise<DatabaseResult<Artifact>> {
  const result = await client.insert("artifacts", {
    application_id: input.applicationId,
    build_request_id: input.buildRequestId ?? null,
    kind: input.kind,
    name: input.name,
    storage_path: input.storagePath,
    mime_type: input.mimeType ?? "application/octet-stream",
    size_bytes: input.sizeBytes ?? 0,
    checksum: input.checksum ?? null,
    created_by: input.createdBy ?? null,
  });
  if (!result.ok) return result;
  return { ok: true, data: toArtifact(result.data) };
}

export async function getArtifact(
  client: DatabaseClient,
  artifactId: string,
): Promise<DatabaseResult<Artifact | null>> {
  return selectOne(client, "artifacts", artifactId, toArtifact);
}

export async function listArtifacts(
  client: DatabaseClient,
  applicationId: string,
): Promise<DatabaseResult<Artifact[]>> {
  return selectMany(
    client,
    "artifacts",
    {
      match: { application_id: applicationId },
      orderBy: { column: "created_at", ascending: false },
    },
    toArtifact,
  );
}

export async function deleteArtifact(
  client: DatabaseClient,
  artifactId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "artifacts", { id: artifactId });
}
