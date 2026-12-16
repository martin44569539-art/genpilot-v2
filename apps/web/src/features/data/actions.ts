"use server";

import {
  LIBRARY_MIME_TYPES,
  STORAGE_LIMITS,
  createApplication,
  createConversation,
  createProject,
  getProject,
  getWorkspace,
  type DatabaseClient,
  type DatabaseErrorCode,
} from "@genpilot/database";
import { authorize, type SessionUser } from "@genpilot/security";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { createRequestDatabase } from "@/lib/supabase/database";
import type { ServerSupabaseClient } from "@/lib/supabase/server";
import { uploadLibraryFile } from "@/lib/supabase/storage-gateway";
import type { DataFormState } from "@/features/data/form-state";
import {
  checkFileName,
  checkName,
  checkSlug,
  isUuid,
  slugify,
  type DataIssue,
} from "@genpilot/shared";

function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function failure(message: string, issues?: DataIssue[]): DataFormState {
  return issues && issues.length > 0
    ? { status: "error", message, issues }
    : { status: "error", message };
}

function databaseMessage(code: DatabaseErrorCode): string {
  switch (code) {
    case "conflict":
      return "Ya existe un registro con ese identificador.";
    case "invalid":
      return "Los datos no cumplen una regla de la base de datos.";
    case "forbidden":
      return "Tu cuenta no puede hacer este cambio.";
    case "not_found":
      return "El registro no existe o no tienes acceso.";
    case "unavailable":
      return "La base de datos no está disponible ahora.";
    default:
      return "No se pudo completar la operación.";
  }
}

type WriteContext =
  | { ok: true; user: SessionUser; db: DatabaseClient; supabase: ServerSupabaseClient }
  | { ok: false; state: DataFormState };

async function openWrite(): Promise<WriteContext> {
  const user = await getSessionUser();
  if (!user) return { ok: false, state: failure("Necesitas iniciar sesión.") };
  if (!authorize(user, "chat:write").allowed) {
    return { ok: false, state: failure("Tu cuenta no puede cambiar datos.") };
  }

  const request = await createRequestDatabase();
  if (!request) {
    return { ok: false, state: failure("Falta configurar Supabase en este entorno.") };
  }

  return { ok: true, user, db: request.db, supabase: request.supabase };
}

export async function createProjectAction(
  _previous: DataFormState,
  formData: FormData,
): Promise<DataFormState> {
  const context = await openWrite();
  if (!context.ok) return context.state;

  const workspaceId = readField(formData, "workspaceId");
  const name = readField(formData, "name");
  const rawSlug = readField(formData, "slug");
  const slug = rawSlug.length > 0 ? rawSlug.toLowerCase() : slugify(name);

  const issues: DataIssue[] = [];
  if (!isUuid(workspaceId)) issues.push({ field: "workspaceId", message: "Espacio no válido." });
  const nameIssue = checkName(name);
  if (nameIssue) issues.push(nameIssue);
  const slugIssue = checkSlug(slug);
  if (slugIssue) issues.push(slugIssue);
  if (issues.length > 0) return failure("Revisa los campos.", issues);

  const workspace = await getWorkspace(context.db, workspaceId);
  if (!workspace.ok) return failure(databaseMessage(workspace.error.code));
  if (!workspace.data) return failure("El espacio no existe o no tienes acceso.");

  const result = await createProject(context.db, {
    workspaceId,
    name,
    slug,
    createdBy: context.user.id,
  });
  if (!result.ok) return failure(databaseMessage(result.error.code));

  revalidatePath("/datos");
  return { status: "success", message: `Proyecto «${result.data.name}» creado.` };
}

export async function createApplicationAction(
  _previous: DataFormState,
  formData: FormData,
): Promise<DataFormState> {
  const context = await openWrite();
  if (!context.ok) return context.state;

  const projectId = readField(formData, "projectId");
  const name = readField(formData, "name");
  const rawSlug = readField(formData, "slug");
  const slug = rawSlug.length > 0 ? rawSlug.toLowerCase() : slugify(name);

  const issues: DataIssue[] = [];
  if (!isUuid(projectId)) issues.push({ field: "projectId", message: "Elige un proyecto." });
  const nameIssue = checkName(name);
  if (nameIssue) issues.push(nameIssue);
  const slugIssue = checkSlug(slug);
  if (slugIssue) issues.push(slugIssue);
  if (issues.length > 0) return failure("Revisa los campos.", issues);

  const project = await getProject(context.db, projectId);
  if (!project.ok) return failure(databaseMessage(project.error.code));
  if (!project.data) return failure("El proyecto no existe o no tienes acceso.");

  const result = await createApplication(context.db, {
    projectId,
    name,
    slug,
    createdBy: context.user.id,
  });
  if (!result.ok) return failure(databaseMessage(result.error.code));

  revalidatePath("/datos");
  return { status: "success", message: `Aplicación «${result.data.name}» creada.` };
}

export async function createConversationAction(
  _previous: DataFormState,
  formData: FormData,
): Promise<DataFormState> {
  const context = await openWrite();
  if (!context.ok) return context.state;

  const workspaceId = readField(formData, "workspaceId");
  const title = readField(formData, "title");
  const projectId = readField(formData, "projectId");

  const issues: DataIssue[] = [];
  if (!isUuid(workspaceId)) issues.push({ field: "workspaceId", message: "Espacio no válido." });
  const titleIssue = checkName(title, "title");
  if (titleIssue) issues.push(titleIssue);
  if (projectId.length > 0 && !isUuid(projectId)) {
    issues.push({ field: "projectId", message: "Proyecto no válido." });
  }
  if (issues.length > 0) return failure("Revisa los campos.", issues);

  const workspace = await getWorkspace(context.db, workspaceId);
  if (!workspace.ok) return failure(databaseMessage(workspace.error.code));
  if (!workspace.data) return failure("El espacio no existe o no tienes acceso.");

  if (projectId.length > 0) {
    const project = await getProject(context.db, projectId);
    if (!project.ok) return failure(databaseMessage(project.error.code));
    if (!project.data || project.data.workspaceId !== workspaceId) {
      return failure("El proyecto no pertenece a este espacio.");
    }
  }

  const result = await createConversation(context.db, {
    workspaceId,
    title,
    projectId: projectId.length > 0 ? projectId : null,
    createdBy: context.user.id,
  });
  if (!result.ok) return failure(databaseMessage(result.error.code));

  revalidatePath("/datos");
  return { status: "success", message: `Conversación «${result.data.title}» creada.` };
}

export async function uploadFileAction(
  _previous: DataFormState,
  formData: FormData,
): Promise<DataFormState> {
  const context = await openWrite();
  if (!context.ok) return context.state;

  const workspaceId = readField(formData, "workspaceId");
  const rawFile = formData.get("file");
  const issues: DataIssue[] = [];

  if (!isUuid(workspaceId)) issues.push({ field: "workspaceId", message: "Espacio no válido." });
  if (!(rawFile instanceof File) || rawFile.size === 0) {
    issues.push({ field: "file", message: "Elige un archivo." });
  } else {
    if (rawFile.size > STORAGE_LIMITS.library) {
      issues.push({ field: "file", message: "El archivo supera el límite de 10 MB." });
    }
    if (!LIBRARY_MIME_TYPES.includes(rawFile.type)) {
      issues.push({
        field: "file",
        message: "Tipo no permitido. Usa png, jpeg, webp, svg, json, markdown o texto.",
      });
    }
    const fileNameIssue = checkFileName(rawFile.name);
    if (fileNameIssue) issues.push(fileNameIssue);
  }
  if (issues.length > 0) return failure("Revisa los campos.", issues);

  if (!(rawFile instanceof File)) return failure("Elige un archivo.");

  const workspace = await getWorkspace(context.db, workspaceId);
  if (!workspace.ok) return failure(databaseMessage(workspace.error.code));
  if (!workspace.data) return failure("El espacio no existe o no tienes acceso.");

  const bytes = await rawFile.arrayBuffer();
  const result = await uploadLibraryFile(context.supabase, {
    workspaceId,
    fileName: rawFile.name,
    contentType: rawFile.type,
    bytes,
  });
  if (!result.ok) return failure(databaseMessage(result.error.code));

  revalidatePath("/datos");
  revalidatePath("/biblioteca");
  return { status: "success", message: `Archivo «${rawFile.name}» subido.` };
}
