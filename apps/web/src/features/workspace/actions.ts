"use server";

import { updateWorkspaceSettings } from "@genpilot/project-manager";
import { authorize } from "@genpilot/security";
import { revalidatePath } from "next/cache";
import { loadWorkspaceAccess } from "@/lib/workspace";
import {
  INITIAL_WORKSPACE_STATE,
  type WorkspaceActionState,
} from "@/features/workspace/form-state";

function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function errorState(
  message: string,
  issues?: WorkspaceActionState["issues"],
): WorkspaceActionState {
  return { status: "error", message, ...(issues && issues.length > 0 ? { issues } : {}) };
}

export async function updateWorkspaceAction(
  _previous: WorkspaceActionState = INITIAL_WORKSPACE_STATE,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const access = await loadWorkspaceAccess();
  if (!access.ok) return errorState(access.message);
  if (!authorize(access.data.user, "chat:write").allowed) {
    return errorState("Tu cuenta no puede cambiar la configuración del espacio.");
  }

  const name = readField(formData, "name");
  const slug = readField(formData, "slug");

  const result = await updateWorkspaceSettings(access.data.db, {
    workspaceId: access.data.workspace.id,
    actorId: access.data.user.id,
    name,
    slug,
  });
  if (!result.ok) return errorState(result.error.message, result.error.issues);

  revalidatePath("/", "layout");
  return { status: "success", message: `Espacio «${result.data.name}» actualizado.` };
}
