import type { DatabaseErrorCode } from "@genpilot/database";
import type { DataIssue } from "@genpilot/shared";

export type ManagerErrorCode = "validation" | DatabaseErrorCode;

export type ManagerError = {
  code: ManagerErrorCode;
  message: string;
  issues?: readonly DataIssue[];
};

export type ManagerResult<T> = { ok: true; data: T } | { ok: false; error: ManagerError };

const MESSAGES: Record<DatabaseErrorCode, string> = {
  conflict: "Ya existe un registro con ese identificador.",
  invalid: "Los datos no cumplen una regla de la base de datos.",
  forbidden: "Tu cuenta no puede hacer este cambio.",
  not_found: "El registro no existe o no tienes acceso.",
  unavailable: "La base de datos no está disponible ahora.",
  unknown: "No se pudo completar la operación.",
};

export function databaseFailureResult<T>(code: DatabaseErrorCode): ManagerResult<T> {
  return { ok: false, error: { code, message: MESSAGES[code] } };
}

export function validationFailure(issues: readonly DataIssue[]): ManagerResult<never> {
  return { ok: false, error: { code: "validation", message: "Revisa los campos.", issues } };
}

export function managerFailure(code: DatabaseErrorCode, message?: string): ManagerResult<never> {
  return { ok: false, error: { code, message: message ?? MESSAGES[code] } };
}
