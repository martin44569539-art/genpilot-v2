import {
  createProject as insertProject,
  deleteProject as removeProject,
  getProject,
  getWorkspace,
  listProjects,
  updateProject as patchProject,
  type DatabaseClient,
  type Project,
  type ProjectStatus,
} from "@genpilot/database";
import {
  checkDescription,
  checkName,
  checkSlug,
  isUuid,
  slugify,
  type DataIssue,
} from "@genpilot/shared";
import { databaseFailureResult, validationFailure, type ManagerResult } from "../src/result";

export const PROJECT_STATUSES = ["active", "archived"] as const;

export function isProjectStatus(value: string): value is ProjectStatus {
  return (PROJECT_STATUSES as readonly string[]).includes(value);
}

export type ProjectFilter = {
  query?: string;
  status?: ProjectStatus | "";
};

/** Filters and orders projects for the list screen. Pure and safe to unit test. */
export function filterProjects(
  projects: readonly Project[],
  filter: ProjectFilter = {},
): Project[] {
  const query = (filter.query ?? "").trim().toLowerCase();
  const status = filter.status ?? "";
  return projects
    .filter((project) => (status ? project.status === status : true))
    .filter((project) => {
      if (!query) return true;
      return (
        project.name.toLowerCase().includes(query) ||
        project.slug.toLowerCase().includes(query) ||
        project.description.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export type CreateProjectCommand = {
  workspaceId: string;
  name: string;
  slug?: string;
  description?: string;
  createdBy: string;
};

export async function createProject(
  client: DatabaseClient,
  command: CreateProjectCommand,
): Promise<ManagerResult<Project>> {
  const name = command.name.trim();
  const rawSlug = (command.slug ?? "").trim().toLowerCase();
  const slug = rawSlug.length > 0 ? rawSlug : slugify(name);
  const description = (command.description ?? "").trim();
  const issues: DataIssue[] = [];

  if (!isUuid(command.workspaceId)) {
    issues.push({ field: "workspaceId", message: "Espacio no válido." });
  }
  const nameIssue = checkName(name);
  if (nameIssue) issues.push(nameIssue);
  const slugIssue = checkSlug(slug);
  if (slugIssue) issues.push(slugIssue);
  const descriptionIssue = checkDescription(description);
  if (descriptionIssue) issues.push(descriptionIssue);
  if (issues.length > 0) return validationFailure(issues);

  const workspace = await getWorkspace(client, command.workspaceId);
  if (!workspace.ok) return databaseFailureResult(workspace.error.code);
  if (!workspace.data) {
    return {
      ok: false,
      error: { code: "not_found", message: "El espacio no existe o no tienes acceso." },
    };
  }

  const result = await insertProject(client, {
    workspaceId: command.workspaceId,
    name,
    slug,
    description,
    createdBy: command.createdBy,
  });
  if (!result.ok) return databaseFailureResult(result.error.code);
  return { ok: true, data: result.data };
}

export type UpdateProjectCommand = {
  projectId: string;
  name?: string;
  slug?: string;
  description?: string;
  status?: string;
};

export async function updateProject(
  client: DatabaseClient,
  command: UpdateProjectCommand,
): Promise<ManagerResult<Project>> {
  if (!isUuid(command.projectId)) {
    return validationFailure([{ field: "projectId", message: "Proyecto no válido." }]);
  }

  const issues: DataIssue[] = [];
  let name: string | undefined;
  let slug: string | undefined;
  let description: string | undefined;
  let status: ProjectStatus | undefined;

  if (command.name !== undefined) {
    name = command.name.trim();
    const nameIssue = checkName(name);
    if (nameIssue) issues.push(nameIssue);
  }
  if (command.slug !== undefined) {
    slug = command.slug.trim().toLowerCase();
    const slugIssue = checkSlug(slug);
    if (slugIssue) issues.push(slugIssue);
  }
  if (command.description !== undefined) {
    description = command.description.trim();
    const descriptionIssue = checkDescription(description);
    if (descriptionIssue) issues.push(descriptionIssue);
  }
  if (command.status !== undefined) {
    if (!isProjectStatus(command.status)) {
      issues.push({ field: "status", message: "Estado no válido: usa activo o archivado." });
    } else {
      status = command.status;
    }
  }
  if (issues.length > 0) return validationFailure(issues);

  const current = await getProject(client, command.projectId);
  if (!current.ok) return databaseFailureResult(current.error.code);
  if (!current.data) {
    return {
      ok: false,
      error: { code: "not_found", message: "El proyecto no existe o no tienes acceso." },
    };
  }

  const result = await patchProject(client, command.projectId, { name, slug, description, status });
  if (!result.ok) return databaseFailureResult(result.error.code);
  return { ok: true, data: result.data };
}

export async function deleteProject(
  client: DatabaseClient,
  projectId: string,
): Promise<ManagerResult<Project>> {
  if (!isUuid(projectId)) {
    return validationFailure([{ field: "projectId", message: "Proyecto no válido." }]);
  }

  const current = await getProject(client, projectId);
  if (!current.ok) return databaseFailureResult(current.error.code);
  if (!current.data) {
    return {
      ok: false,
      error: { code: "not_found", message: "El proyecto no existe o no tienes acceso." },
    };
  }

  const result = await removeProject(client, projectId);
  if (!result.ok) return databaseFailureResult(result.error.code);
  if (!result.data) {
    return {
      ok: false,
      error: { code: "not_found", message: "El proyecto no existe o no tienes acceso." },
    };
  }
  return { ok: true, data: current.data };
}

export async function getProjectDetails(
  client: DatabaseClient,
  projectId: string,
): Promise<ManagerResult<Project>> {
  if (!isUuid(projectId)) {
    return validationFailure([{ field: "projectId", message: "Proyecto no válido." }]);
  }
  const result = await getProject(client, projectId);
  if (!result.ok) return databaseFailureResult(result.error.code);
  if (!result.data) {
    return {
      ok: false,
      error: { code: "not_found", message: "El proyecto no existe o no tienes acceso." },
    };
  }
  return { ok: true, data: result.data };
}

export async function listWorkspaceProjects(
  client: DatabaseClient,
  workspaceId: string,
  filter: ProjectFilter = {},
): Promise<ManagerResult<Project[]>> {
  if (!isUuid(workspaceId)) {
    return validationFailure([{ field: "workspaceId", message: "Espacio no válido." }]);
  }
  if (filter.status && !isProjectStatus(filter.status)) {
    return validationFailure([
      { field: "status", message: "Estado no válido: usa activo o archivado." },
    ]);
  }

  const result = await listProjects(client, workspaceId);
  if (!result.ok) return databaseFailureResult(result.error.code);
  return { ok: true, data: filterProjects(result.data, filter) };
}
