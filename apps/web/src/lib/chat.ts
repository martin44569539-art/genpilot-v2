import { authorize } from "@genpilot/security";
import type { ChatError } from "@genpilot/chat";
import { errorResponse } from "@/lib/api/guard";
import { canWriteWorkspace, loadWorkspaceAccess, type WorkspaceAccess } from "@/lib/workspace";

export type ChatApiAccess =
  { ok: true; access: WorkspaceAccess } | { ok: false; response: Response };

const FAILURE_STATUS: Record<string, number> = {
  unauthenticated: 401,
  forbidden: 403,
  unconfigured: 503,
  unavailable: 503,
  no_workspace: 404,
};

/** Session, chat permission and a workspace are required for chat routes. */
export async function openChatApi(write: boolean): Promise<ChatApiAccess> {
  const access = await loadWorkspaceAccess();
  if (!access.ok) {
    const status = FAILURE_STATUS[access.reason] ?? 500;
    const code = access.reason === "no_workspace" ? "not_found" : access.reason;
    return { ok: false, response: errorResponse(status, code, access.message) };
  }

  if (write) {
    if (!authorize(access.data.user, "chat:write").allowed || !canWriteWorkspace(access.data)) {
      return {
        ok: false,
        response: errorResponse(
          403,
          "forbidden",
          "Tu cuenta no puede cambiar datos de este espacio.",
        ),
      };
    }
  }

  return { ok: true, access: access.data };
}

export function chatErrorStatus(error: ChatError): number {
  switch (error.code) {
    case "validation":
    case "invalid":
    case "invalid_request":
    case "output_limit":
      return 400;
    case "unauthorized":
      return 401;
    case "forbidden":
      return 403;
    case "not_found":
      return 404;
    case "conflict":
      return 409;
    case "rate_limited":
      return 429;
    case "unavailable":
    case "unconfigured":
      return 503;
    default:
      return 500;
  }
}

export function chatErrorResponse(error: ChatError): Response {
  return errorResponse(chatErrorStatus(error), error.code, error.message);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function rejectUnknownFields(
  body: Record<string, unknown>,
  allowed: readonly string[],
): string | null {
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) return `Campo desconocido: ${key}.`;
  }
  return null;
}

export async function readJsonBody(
  request: Request,
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; response: Response }> {
  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    return {
      ok: false,
      response: errorResponse(400, "invalid_request", "La solicitud no es JSON."),
    };
  }
  if (!isRecord(parsed)) {
    return {
      ok: false,
      response: errorResponse(400, "invalid_request", "La solicitud debe ser un objeto."),
    };
  }
  return { ok: true, body: parsed };
}
