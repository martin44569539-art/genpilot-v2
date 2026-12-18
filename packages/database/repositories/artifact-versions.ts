import type { DatabaseClient, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  compact,
  deleteRow,
  readNullableString,
  readNumber,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
  updateRow,
} from "./support";
import type { ArtifactVersion } from "../types/entities";

function toArtifactVersion(row: Row): ArtifactVersion {
  return {
    id: readString(row, "id"),
    artifactId: readString(row, "artifact_id"),
    versionNumber: readNumber(row, "version_number"),
    storagePath: readString(row, "storage_path"),
    sizeBytes: readNumber(row, "size_bytes"),
    checksum: readNullableString(row, "checksum"),
    changeNote: readString(row, "change_note"),
    createdBy: readNullableString(row, "created_by"),
    createdAt: readTimestamp(row, "created_at"),
  };
}

export type CreateArtifactVersionInput = {
  artifactId: string;
  versionNumber: number;
  storagePath: string;
  sizeBytes?: number;
  checksum?: string | null;
  changeNote?: string;
  createdBy?: string | null;
};

export async function createArtifactVersion(
  client: DatabaseClient,
  input: CreateArtifactVersionInput,
): Promise<DatabaseResult<ArtifactVersion>> {
  const result = await client.insert("artifact_versions", {
    artifact_id: input.artifactId,
    version_number: input.versionNumber,
    storage_path: input.storagePath,
    size_bytes: input.sizeBytes ?? 0,
    checksum: input.checksum ?? null,
    change_note: input.changeNote ?? "",
    created_by: input.createdBy ?? null,
  });
  if (!result.ok) return result;
  return { ok: true, data: toArtifactVersion(result.data) };
}

export async function getArtifactVersion(
  client: DatabaseClient,
  versionId: string,
): Promise<DatabaseResult<ArtifactVersion | null>> {
  return selectOne(client, "artifact_versions", versionId, toArtifactVersion);
}

export async function listArtifactVersions(
  client: DatabaseClient,
  artifactId: string,
): Promise<DatabaseResult<ArtifactVersion[]>> {
  return selectMany(
    client,
    "artifact_versions",
    { match: { artifact_id: artifactId }, orderBy: { column: "version_number", ascending: false } },
    toArtifactVersion,
  );
}

export async function updateArtifactVersion(
  client: DatabaseClient,
  versionId: string,
  patch: { changeNote?: string; checksum?: string | null },
): Promise<DatabaseResult<ArtifactVersion>> {
  const values = compact({
    change_note: patch.changeNote,
    checksum: patch.checksum,
  });
  return updateRow(client, "artifact_versions", { id: versionId }, values, toArtifactVersion);
}

export async function deleteArtifactVersion(
  client: DatabaseClient,
  versionId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "artifact_versions", { id: versionId });
}
