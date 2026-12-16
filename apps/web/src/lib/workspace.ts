import {
  findPrimaryWorkspace,
  getWorkspaceOverview,
  type WorkspaceOverview,
} from "@genpilot/project-manager";
import { authorize, type SessionUser } from "@genpilot/security";
import type { DatabaseClient } from "@genpilot/database";
import { getSessionUser } from "@/lib/auth";
import { createRequestDatabase } from "@/lib/supabase/database";
import type { ServerSupabaseClient } from "@/lib/supabase/server";

export type WorkspaceAccess = WorkspaceOverview & {
  user: SessionUser;
  db: DatabaseClient;
  supabase: ServerSupabaseClient;
};

export type WorkspaceAccessFailureReason =
  "unauthenticated" | "forbidden" | "unconfigured" | "unavailable" | "no_workspace";

export type WorkspaceAccessResult =
  | { ok: true; data: WorkspaceAccess }
  | { ok: false; reason: WorkspaceAccessFailureReason; message: string };

const FAILURE_MESSAGES: Record<WorkspaceAccessFailureReason, string> = {
  unauthenticated: "Necesitas iniciar sesión.",
  forbidden: "Tu cuenta no puede ver los datos de este espacio.",
  unconfigured:
    "Supabase no está configurado. Define NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local.",
  unavailable: "No se pudieron leer los datos del espacio. Intenta de nuevo en un momento.",
  no_workspace: "Tu cuenta todavía no pertenece a ningún espacio de trabajo.",
};

function failure(reason: WorkspaceAccessFailureReason): WorkspaceAccessResult {
  return { ok: false, reason, message: FAILURE_MESSAGES[reason] };
}

/** Loads the session, the session-scoped data client and the user's workspace. */
export async function loadWorkspaceAccess(): Promise<WorkspaceAccessResult> {
  const user = await getSessionUser();
  if (!user) return failure("unauthenticated");

  if (!authorize(user, "chat:read").allowed) return failure("forbidden");

  const request = await createRequestDatabase();
  if (!request) return failure("unconfigured");

  const primary = await findPrimaryWorkspace(request.db);
  if (!primary.ok) return failure("unavailable");
  if (!primary.data) return failure("no_workspace");

  const overview = await getWorkspaceOverview(request.db, primary.data.id, user.id);
  if (!overview.ok) return failure("unavailable");

  return {
    ok: true,
    data: {
      ...overview.data,
      user,
      db: request.db,
      supabase: request.supabase,
    },
  };
}

/** Owners and editors may change workspace data; viewers only read. */
export function canWriteWorkspace(access: WorkspaceAccess): boolean {
  return access.role === "owner" || access.role === "editor";
}
