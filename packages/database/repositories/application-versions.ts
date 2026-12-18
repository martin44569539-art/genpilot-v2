import type { DatabaseClient, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  compact,
  deleteRow,
  readBoolean,
  readNullableTimestamp,
  readNumber,
  readJsonObject,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
  updateRow,
} from "./support";
import type { ApplicationVersion, JsonObject } from "../types/entities";

function toApplicationVersion(row: Row): ApplicationVersion {
  return {
    id: readString(row, "id"),
    applicationId: readString(row, "application_id"),
    versionNumber: readNumber(row, "version_number"),
    label: readString(row, "label"),
    changeNote: readString(row, "change_note"),
    snapshot: readJsonObject(row, "snapshot"),
    isPublished: readBoolean(row, "is_published"),
    publishedAt: readNullableTimestamp(row, "published_at"),
    createdBy: readString(row, "created_by"),
    createdAt: readTimestamp(row, "created_at"),
  };
}

export type CreateApplicationVersionInput = {
  applicationId: string;
  versionNumber: number;
  label?: string;
  changeNote?: string;
  snapshot?: JsonObject;
  isPublished?: boolean;
  publishedAt?: string | null;
  createdBy: string;
};

export async function createApplicationVersion(
  client: DatabaseClient,
  input: CreateApplicationVersionInput,
): Promise<DatabaseResult<ApplicationVersion>> {
  const result = await client.insert("application_versions", {
    application_id: input.applicationId,
    version_number: input.versionNumber,
    label: input.label ?? "",
    change_note: input.changeNote ?? "",
    snapshot: input.snapshot ?? {},
    is_published: input.isPublished ?? false,
    published_at: input.publishedAt ?? null,
    created_by: input.createdBy,
  });
  if (!result.ok) return result;
  return { ok: true, data: toApplicationVersion(result.data) };
}

export async function getApplicationVersion(
  client: DatabaseClient,
  versionId: string,
): Promise<DatabaseResult<ApplicationVersion | null>> {
  return selectOne(client, "application_versions", versionId, toApplicationVersion);
}

export async function listApplicationVersions(
  client: DatabaseClient,
  applicationId: string,
): Promise<DatabaseResult<ApplicationVersion[]>> {
  return selectMany(
    client,
    "application_versions",
    {
      match: { application_id: applicationId },
      orderBy: { column: "version_number", ascending: false },
    },
    toApplicationVersion,
  );
}

export async function getPublishedApplicationVersion(
  client: DatabaseClient,
  applicationId: string,
): Promise<DatabaseResult<ApplicationVersion | null>> {
  const result = await selectMany(
    client,
    "application_versions",
    {
      match: { application_id: applicationId, is_published: true },
      orderBy: { column: "version_number", ascending: false },
      limit: 1,
    },
    toApplicationVersion,
  );
  if (!result.ok) return result;
  return { ok: true, data: result.data[0] ?? null };
}

export async function updateApplicationVersion(
  client: DatabaseClient,
  versionId: string,
  patch: {
    label?: string;
    changeNote?: string;
    snapshot?: JsonObject;
    isPublished?: boolean;
    publishedAt?: string | null;
  },
): Promise<DatabaseResult<ApplicationVersion>> {
  const values = compact({
    label: patch.label,
    change_note: patch.changeNote,
    snapshot: patch.snapshot,
    is_published: patch.isPublished,
    published_at: patch.publishedAt,
  });
  return updateRow(client, "application_versions", { id: versionId }, values, toApplicationVersion);
}

export async function deleteApplicationVersion(
  client: DatabaseClient,
  versionId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "application_versions", { id: versionId });
}
