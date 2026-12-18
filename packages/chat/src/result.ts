import type { AiErrorCode } from "@genpilot/ai-engine";
import type { DatabaseErrorCode } from "@genpilot/database";

export type ChatErrorCode = "validation" | DatabaseErrorCode | AiErrorCode;

export type ChatIssue = { field: string; message: string };

export type ChatError = {
  code: ChatErrorCode;
  message: string;
  issues?: readonly ChatIssue[];
  retryable?: boolean;
};

export type ChatFailure = { ok: false; error: ChatError };
export type ChatResult<T> = { ok: true; data: T } | ChatFailure;

const DATABASE_MESSAGES: Record<DatabaseErrorCode, string> = {
  conflict: "Ya existe un registro con ese identificador.",
  invalid: "Los datos no cumplen una regla de la base de datos.",
  forbidden: "Tu cuenta no puede hacer este cambio.",
  not_found: "El registro no existe o no tienes acceso.",
  unavailable: "La base de datos no está disponible ahora.",
  unknown: "No se pudo completar la operación.",
};

export function chatFailure(
  code: DatabaseErrorCode | AiErrorCode,
  message?: string,
  options: { retryable?: boolean } = {},
): ChatFailure {
  const fallback =
    code in DATABASE_MESSAGES
      ? DATABASE_MESSAGES[code as DatabaseErrorCode]
      : "No se pudo completar la solicitud de chat.";
  return { ok: false, error: { code, message: message ?? fallback, ...options } };
}

export function validationFailure(issues: readonly ChatIssue[]): ChatFailure {
  const first = issues[0];
  return {
    ok: false,
    error: {
      code: "validation",
      message: first ? first.message : "Revisa los campos.",
      issues,
    },
  };
}

export function databaseResult<T>(
  result: { ok: true; data: T } | { ok: false; error: { code: DatabaseErrorCode } },
): ChatResult<T> {
  if (!result.ok) return chatFailure(result.error.code);
  return result;
}
