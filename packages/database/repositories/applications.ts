import type { DatabaseClient, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  compact,
  deleteRow,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
  updateRow,
} from "./support";
import type { Application, ApplicationStatus } from "../types/entities";

function toApplication(row: Row): Application {
  return {
    id: readString(row, "id"),
    projectId: readString(row, "project_id"),
    name: readString(row, "name"),
    slug: readString(row, "slug"),
    framework: readString(row, "framework"),
    status: readString(row, "status") as ApplicationStatus,
    createdBy: readString(row, "created_by"),
    createdAt: readTimestamp(row, "created_at"),
    updatedAt: readTimestamp(row, "updated_at"),
  };
}

export type CreateApplicationInput = {
  projectId: string;
  name: string;
  slug: string;
  framework?: string;
  createdBy: string;
};

export async function createApplication(
  client: DatabaseClient,
  input: CreateApplicationInput,
): Promise<DatabaseResult<Application>> {
  const result = await client.insert("applications", {
    project_id: input.projectId,
    name: input.name,
    slug: input.slug,
    framework: input.framework ?? "next",
    created_by: input.createdBy,
  });
  if (!result.ok) return result;
  return { ok: true, data: toApplication(result.data) };
}

export async function getApplication(
  client: DatabaseClient,
  applicationId: string,
): Promise<DatabaseResult<Application | null>> {
  return selectOne(client, "applications", applicationId, toApplication);
}

export async function listApplications(
  client: DatabaseClient,
  projectId: string,
): Promise<DatabaseResult<Application[]>> {
  return selectMany(
    client,
    "applications",
    { match: { project_id: projectId }, orderBy: { column: "created_at", ascending: false } },
    toApplication,
  );
}

export async function updateApplication(
  client: DatabaseClient,
  applicationId: string,
  patch: { name?: string; slug?: string; framework?: string; status?: ApplicationStatus },
): Promise<DatabaseResult<Application>> {
  const values = compact({
    name: patch.name,
    slug: patch.slug,
    framework: patch.framework,
    status: patch.status,
  });
  return updateRow(client, "applications", { id: applicationId }, values, toApplication);
}

export async function deleteApplication(
  client: DatabaseClient,
  applicationId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "applications", { id: applicationId });
}
