import type { DatabaseClient, Row } from "./client";
import { databaseFailure, type DatabaseResult } from "./errors";
import {
  compact,
  deleteRow,
  firstMapped,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
  updateRow,
} from "./support";
import type { Workspace, WorkspaceMember, WorkspaceRole } from "../types/entities";

function toWorkspace(row: Row): Workspace {
  return {
    id: readString(row, "id"),
    name: readString(row, "name"),
    slug: readString(row, "slug"),
    createdBy: readString(row, "created_by"),
    createdAt: readTimestamp(row, "created_at"),
    updatedAt: readTimestamp(row, "updated_at"),
  };
}

function toWorkspaceMember(row: Row): WorkspaceMember {
  return {
    workspaceId: readString(row, "workspace_id"),
    userId: readString(row, "user_id"),
    role: readString(row, "role") as WorkspaceRole,
    joinedAt: readTimestamp(row, "joined_at"),
  };
}

export type CreateWorkspaceInput = { name: string; slug: string; createdBy: string };

/** The database trigger makes the creator an owner member. */
export async function createWorkspace(
  client: DatabaseClient,
  input: CreateWorkspaceInput,
): Promise<DatabaseResult<Workspace>> {
  const result = await client.insert("workspaces", {
    name: input.name,
    slug: input.slug,
    created_by: input.createdBy,
  });
  if (!result.ok) return result;
  return { ok: true, data: toWorkspace(result.data) };
}

export async function getWorkspace(
  client: DatabaseClient,
  workspaceId: string,
): Promise<DatabaseResult<Workspace | null>> {
  return selectOne(client, "workspaces", workspaceId, toWorkspace);
}

export async function listWorkspaces(client: DatabaseClient): Promise<DatabaseResult<Workspace[]>> {
  return selectMany(
    client,
    "workspaces",
    { orderBy: { column: "created_at", ascending: false } },
    toWorkspace,
  );
}

export async function updateWorkspace(
  client: DatabaseClient,
  workspaceId: string,
  patch: { name?: string; slug?: string },
): Promise<DatabaseResult<Workspace>> {
  const values = compact({ name: patch.name, slug: patch.slug });
  return updateRow(client, "workspaces", { id: workspaceId }, values, toWorkspace);
}

export async function deleteWorkspace(
  client: DatabaseClient,
  workspaceId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "workspaces", { id: workspaceId });
}

export async function listWorkspaceMembers(
  client: DatabaseClient,
  workspaceId: string,
): Promise<DatabaseResult<WorkspaceMember[]>> {
  return selectMany(
    client,
    "workspace_members",
    { match: { workspace_id: workspaceId }, orderBy: { column: "joined_at", ascending: true } },
    toWorkspaceMember,
  );
}

export async function addWorkspaceMember(
  client: DatabaseClient,
  input: { workspaceId: string; userId: string; role: WorkspaceRole },
): Promise<DatabaseResult<WorkspaceMember>> {
  const result = await client.insert("workspace_members", {
    workspace_id: input.workspaceId,
    user_id: input.userId,
    role: input.role,
  });
  if (!result.ok) return result;
  return { ok: true, data: toWorkspaceMember(result.data) };
}

export async function updateWorkspaceMemberRole(
  client: DatabaseClient,
  input: { workspaceId: string; userId: string; role: WorkspaceRole },
): Promise<DatabaseResult<WorkspaceMember>> {
  const result = await client.update(
    "workspace_members",
    { workspace_id: input.workspaceId, user_id: input.userId },
    { role: input.role },
  );
  if (!result.ok) return result;
  const member = firstMapped(result.data, toWorkspaceMember);
  if (!member) return databaseFailure("not_found");
  return { ok: true, data: member };
}

export async function removeWorkspaceMember(
  client: DatabaseClient,
  input: { workspaceId: string; userId: string },
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "workspace_members", {
    workspace_id: input.workspaceId,
    user_id: input.userId,
  });
}
