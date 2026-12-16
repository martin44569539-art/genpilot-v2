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
import type { Project, ProjectStatus } from "../types/entities";

function toProject(row: Row): Project {
  return {
    id: readString(row, "id"),
    workspaceId: readString(row, "workspace_id"),
    name: readString(row, "name"),
    slug: readString(row, "slug"),
    description: readString(row, "description"),
    status: readString(row, "status") as ProjectStatus,
    createdBy: readString(row, "created_by"),
    createdAt: readTimestamp(row, "created_at"),
    updatedAt: readTimestamp(row, "updated_at"),
  };
}

export type CreateProjectInput = {
  workspaceId: string;
  name: string;
  slug: string;
  description?: string;
  createdBy: string;
};

export async function createProject(
  client: DatabaseClient,
  input: CreateProjectInput,
): Promise<DatabaseResult<Project>> {
  const result = await client.insert("projects", {
    workspace_id: input.workspaceId,
    name: input.name,
    slug: input.slug,
    description: input.description ?? "",
    created_by: input.createdBy,
  });
  if (!result.ok) return result;
  return { ok: true, data: toProject(result.data) };
}

export async function getProject(
  client: DatabaseClient,
  projectId: string,
): Promise<DatabaseResult<Project | null>> {
  return selectOne(client, "projects", projectId, toProject);
}

export async function listProjects(
  client: DatabaseClient,
  workspaceId: string,
): Promise<DatabaseResult<Project[]>> {
  return selectMany(
    client,
    "projects",
    { match: { workspace_id: workspaceId }, orderBy: { column: "created_at", ascending: false } },
    toProject,
  );
}

export async function updateProject(
  client: DatabaseClient,
  projectId: string,
  patch: { name?: string; slug?: string; description?: string; status?: ProjectStatus },
): Promise<DatabaseResult<Project>> {
  const values = compact({
    name: patch.name,
    slug: patch.slug,
    description: patch.description,
    status: patch.status,
  });
  return updateRow(client, "projects", { id: projectId }, values, toProject);
}

export async function deleteProject(
  client: DatabaseClient,
  projectId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "projects", { id: projectId });
}
