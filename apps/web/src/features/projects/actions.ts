"use server";

import {
  createApplication,
  createProject,
  deleteApplication,
  deleteProject,
  updateApplication,
  updateProject,
} from "@genpilot/project-manager";
import { authorize } from "@genpilot/security";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canWriteWorkspace, loadWorkspaceAccess } from "@/lib/workspace";
import type { ProjectFormState } from "@/features/projects/form-state";

function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function errorState(message: string, issues?: ProjectFormState["issues"]): ProjectFormState {
  return { status: "error", message, ...(issues && issues.length > 0 ? { issues } : {}) };
}

type WriteAccess = Awaited<ReturnType<typeof loadWorkspaceAccess>>;

async function openWrite(): Promise<
  | { ok: true; access: Extract<WriteAccess, { ok: true }>["data"] }
  | { ok: false; state: ProjectFormState }
> {
  const access = await loadWorkspaceAccess();
  if (!access.ok) return { ok: false, state: errorState(access.message) };
  if (!authorize(access.data.user, "chat:write").allowed || !canWriteWorkspace(access.data)) {
    return { ok: false, state: errorState("Tu cuenta no puede cambiar datos de este espacio.") };
  }
  return { ok: true, access: access.data };
}

export async function createProjectAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const context = await openWrite();
  if (!context.ok) return context.state;

  const result = await createProject(context.access.db, {
    workspaceId: context.access.workspace.id,
    name: readField(formData, "name"),
    slug: readField(formData, "slug"),
    description: readField(formData, "description"),
    createdBy: context.access.user.id,
  });
  if (!result.ok) return errorState(result.error.message, result.error.issues);

  revalidatePath("/", "layout");
  return { status: "success", message: `Proyecto «${result.data.name}» creado.` };
}

export async function updateProjectAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const context = await openWrite();
  if (!context.ok) return context.state;

  const projectId = readField(formData, "projectId");
  const result = await updateProject(context.access.db, {
    projectId,
    name: readField(formData, "name"),
    slug: readField(formData, "slug"),
    description: readField(formData, "description"),
    status: readField(formData, "status"),
  });
  if (!result.ok) return errorState(result.error.message, result.error.issues);

  revalidatePath("/", "layout");
  if (projectId.length > 0) revalidatePath(`/proyectos/${projectId}`);
  return { status: "success", message: `Proyecto «${result.data.name}» actualizado.` };
}

export async function deleteProjectAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const context = await openWrite();
  if (!context.ok) return context.state;

  const result = await deleteProject(context.access.db, readField(formData, "projectId"));
  if (!result.ok) return errorState(result.error.message, result.error.issues);

  revalidatePath("/", "layout");
  redirect("/proyectos");
}

export async function createApplicationAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const context = await openWrite();
  if (!context.ok) return context.state;

  const projectId = readField(formData, "projectId");
  const result = await createApplication(context.access.db, {
    projectId,
    name: readField(formData, "name"),
    slug: readField(formData, "slug"),
    framework: readField(formData, "framework"),
    createdBy: context.access.user.id,
  });
  if (!result.ok) return errorState(result.error.message, result.error.issues);

  revalidatePath("/", "layout");
  if (projectId.length > 0) revalidatePath(`/proyectos/${projectId}`);
  return { status: "success", message: `Aplicación «${result.data.name}» creada.` };
}

export async function updateApplicationAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const context = await openWrite();
  if (!context.ok) return context.state;

  const projectId = readField(formData, "projectId");
  const result = await updateApplication(context.access.db, {
    applicationId: readField(formData, "applicationId"),
    name: readField(formData, "name"),
    slug: readField(formData, "slug"),
    framework: readField(formData, "framework"),
    status: readField(formData, "status"),
  });
  if (!result.ok) return errorState(result.error.message, result.error.issues);

  if (projectId.length > 0) revalidatePath(`/proyectos/${projectId}`);
  return { status: "success", message: `Aplicación «${result.data.name}» actualizada.` };
}

export async function deleteApplicationAction(
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const context = await openWrite();
  if (!context.ok) return context.state;

  const projectId = readField(formData, "projectId");
  const result = await deleteApplication(context.access.db, readField(formData, "applicationId"));
  if (!result.ok) return errorState(result.error.message, result.error.issues);

  if (projectId.length > 0) revalidatePath(`/proyectos/${projectId}`);
  return { status: "success", message: `Aplicación «${result.data.name}» eliminada.` };
}
