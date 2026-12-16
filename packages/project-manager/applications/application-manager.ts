import {
  createApplication as insertApplication,
  deleteApplication as removeApplication,
  getApplication,
  getProject,
  listApplications,
  updateApplication as patchApplication,
  type Application,
  type ApplicationStatus,
  type DatabaseClient,
} from "@genpilot/database";
import { checkName, checkSlug, isUuid, slugify, type DataIssue } from "@genpilot/shared";
import { databaseFailureResult, validationFailure, type ManagerResult } from "../src/result";

export const APPLICATION_STATUSES = ["draft", "building", "ready", "failed", "archived"] as const;
export const APPLICATION_FRAMEWORKS = ["next", "react", "static", "other"] as const;
const FRAMEWORK_PATTERN = /^[a-z0-9][a-z0-9+.#-]{1,39}$/;

export function isApplicationStatus(value: string): value is ApplicationStatus {
  return (APPLICATION_STATUSES as readonly string[]).includes(value);
}

function checkFramework(value: string): DataIssue | null {
  if (!FRAMEWORK_PATTERN.test(value)) {
    return {
      field: "framework",
      message: "El marco usa minúsculas, números o signos como +, . y # (2 a 40).",
    };
  }
  return null;
}

export type CreateApplicationCommand = {
  projectId: string;
  name: string;
  slug?: string;
  framework?: string;
  createdBy: string;
};

export async function createApplication(
  client: DatabaseClient,
  command: CreateApplicationCommand,
): Promise<ManagerResult<Application>> {
  const name = command.name.trim();
  const rawSlug = (command.slug ?? "").trim().toLowerCase();
  const slug = rawSlug.length > 0 ? rawSlug : slugify(name);
  const framework = (command.framework ?? "next").trim().toLowerCase();
  const issues: DataIssue[] = [];

  if (!isUuid(command.projectId)) {
    issues.push({ field: "projectId", message: "Elige un proyecto." });
  }
  const nameIssue = checkName(name);
  if (nameIssue) issues.push(nameIssue);
  const slugIssue = checkSlug(slug);
  if (slugIssue) issues.push(slugIssue);
  const frameworkIssue = checkFramework(framework);
  if (frameworkIssue) issues.push(frameworkIssue);
  if (issues.length > 0) return validationFailure(issues);

  const project = await getProject(client, command.projectId);
  if (!project.ok) return databaseFailureResult(project.error.code);
  if (!project.data) {
    return {
      ok: false,
      error: { code: "not_found", message: "El proyecto no existe o no tienes acceso." },
    };
  }

  const result = await insertApplication(client, {
    projectId: command.projectId,
    name,
    slug,
    framework,
    createdBy: command.createdBy,
  });
  if (!result.ok) return databaseFailureResult(result.error.code);
  return { ok: true, data: result.data };
}

export type UpdateApplicationCommand = {
  applicationId: string;
  name?: string;
  slug?: string;
  framework?: string;
  status?: string;
};

export async function updateApplication(
  client: DatabaseClient,
  command: UpdateApplicationCommand,
): Promise<ManagerResult<Application>> {
  if (!isUuid(command.applicationId)) {
    return validationFailure([{ field: "applicationId", message: "Aplicación no válida." }]);
  }

  const issues: DataIssue[] = [];
  let name: string | undefined;
  let slug: string | undefined;
  let framework: string | undefined;
  let status: ApplicationStatus | undefined;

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
  if (command.framework !== undefined) {
    framework = command.framework.trim().toLowerCase();
    const frameworkIssue = checkFramework(framework);
    if (frameworkIssue) issues.push(frameworkIssue);
  }
  if (command.status !== undefined) {
    if (!isApplicationStatus(command.status)) {
      issues.push({ field: "status", message: "Estado de aplicación no válido." });
    } else {
      status = command.status;
    }
  }
  if (issues.length > 0) return validationFailure(issues);

  const current = await getApplication(client, command.applicationId);
  if (!current.ok) return databaseFailureResult(current.error.code);
  if (!current.data) {
    return {
      ok: false,
      error: { code: "not_found", message: "La aplicación no existe o no tienes acceso." },
    };
  }

  const result = await patchApplication(client, command.applicationId, {
    name,
    slug,
    framework,
    status,
  });
  if (!result.ok) return databaseFailureResult(result.error.code);
  return { ok: true, data: result.data };
}

export async function deleteApplication(
  client: DatabaseClient,
  applicationId: string,
): Promise<ManagerResult<Application>> {
  if (!isUuid(applicationId)) {
    return validationFailure([{ field: "applicationId", message: "Aplicación no válida." }]);
  }

  const current = await getApplication(client, applicationId);
  if (!current.ok) return databaseFailureResult(current.error.code);
  if (!current.data) {
    return {
      ok: false,
      error: { code: "not_found", message: "La aplicación no existe o no tienes acceso." },
    };
  }

  const result = await removeApplication(client, applicationId);
  if (!result.ok) return databaseFailureResult(result.error.code);
  if (!result.data) {
    return {
      ok: false,
      error: { code: "not_found", message: "La aplicación no existe o no tienes acceso." },
    };
  }
  return { ok: true, data: current.data };
}

export async function listProjectApplications(
  client: DatabaseClient,
  projectId: string,
): Promise<ManagerResult<Application[]>> {
  if (!isUuid(projectId)) {
    return validationFailure([{ field: "projectId", message: "Proyecto no válido." }]);
  }
  const result = await listApplications(client, projectId);
  if (!result.ok) return databaseFailureResult(result.error.code);
  return { ok: true, data: result.data };
}
