import {
  getWorkspace,
  listWorkspaceMembers,
  listWorkspaces,
  updateWorkspace as patchWorkspace,
  type DatabaseClient,
  type Workspace,
  type WorkspaceMember,
  type WorkspaceRole,
} from "@genpilot/database";
import { checkName, checkSlug, isUuid, type DataIssue } from "@genpilot/shared";
import { databaseFailureResult, validationFailure, type ManagerResult } from "../src/result";

export async function findPrimaryWorkspace(
  client: DatabaseClient,
): Promise<ManagerResult<Workspace | null>> {
  const result = await listWorkspaces(client);
  if (!result.ok) return databaseFailureResult(result.error.code);
  return { ok: true, data: result.data[0] ?? null };
}

export type WorkspaceOverview = {
  workspace: Workspace;
  members: WorkspaceMember[];
  role: WorkspaceRole | null;
};

export function roleForUser(
  members: readonly WorkspaceMember[],
  userId: string,
): WorkspaceRole | null {
  return members.find((member) => member.userId === userId)?.role ?? null;
}

export async function getWorkspaceOverview(
  client: DatabaseClient,
  workspaceId: string,
  userId: string,
): Promise<ManagerResult<WorkspaceOverview>> {
  if (!isUuid(workspaceId)) {
    return validationFailure([{ field: "workspaceId", message: "Espacio no válido." }]);
  }

  const workspace = await getWorkspace(client, workspaceId);
  if (!workspace.ok) return databaseFailureResult(workspace.error.code);
  if (!workspace.data) {
    return {
      ok: false,
      error: { code: "not_found", message: "El espacio no existe o no tienes acceso." },
    };
  }

  const members = await listWorkspaceMembers(client, workspaceId);
  if (!members.ok) return databaseFailureResult(members.error.code);

  return {
    ok: true,
    data: {
      workspace: workspace.data,
      members: members.data,
      role: roleForUser(members.data, userId),
    },
  };
}

export type UpdateWorkspaceCommand = {
  workspaceId: string;
  actorId: string;
  name: string;
  slug: string;
};

export async function updateWorkspaceSettings(
  client: DatabaseClient,
  command: UpdateWorkspaceCommand,
): Promise<ManagerResult<Workspace>> {
  const name = command.name.trim();
  const slug = command.slug.trim().toLowerCase();
  const issues: DataIssue[] = [];

  if (!isUuid(command.workspaceId)) {
    issues.push({ field: "workspaceId", message: "Espacio no válido." });
  }
  const nameIssue = checkName(name);
  if (nameIssue) issues.push(nameIssue);
  const slugIssue = checkSlug(slug);
  if (slugIssue) issues.push(slugIssue);
  if (issues.length > 0) return validationFailure(issues);

  const current = await getWorkspaceOverview(client, command.workspaceId, command.actorId);
  if (!current.ok) return current;
  if (current.data.role !== "owner") {
    return {
      ok: false,
      error: {
        code: "forbidden",
        message: "Solo el propietario del espacio puede cambiar la configuración.",
      },
    };
  }

  const result = await patchWorkspace(client, command.workspaceId, { name, slug });
  if (!result.ok) return databaseFailureResult(result.error.code);
  return { ok: true, data: result.data };
}
