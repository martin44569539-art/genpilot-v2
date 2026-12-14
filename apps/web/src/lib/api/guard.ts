import { authorize, type Permission, type SessionUser } from "@genpilot/security";
import { getSessionUser } from "@/lib/auth";

export type ApiErrorBody = {
  error: { code: string; message: string };
};

export function errorResponse(status: number, code: string, message: string): Response {
  const body: ApiErrorBody = { error: { code, message } };
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

export function okResponse(data: unknown, status = 200): Response {
  return Response.json({ data }, { status, headers: { "cache-control": "no-store" } });
}

export type GuardedAccess = { ok: true; user: SessionUser } | { ok: false; response: Response };

/**
 * Every `/api/v1` handler that touches private data starts here:
 * session first, then the permission.
 */
export async function requirePermission(permission: Permission): Promise<GuardedAccess> {
  const user = await getSessionUser();

  if (!user) {
    return {
      ok: false,
      response: errorResponse(401, "unauthenticated", "Necesitas iniciar sesión."),
    };
  }

  const decision = authorize(user, permission);
  if (decision.allowed) return { ok: true, user };

  return {
    ok: false,
    response: errorResponse(403, "forbidden", "Tu cuenta no tiene permiso para esta acción."),
  };
}
