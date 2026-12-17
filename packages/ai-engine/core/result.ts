import type { AiError } from "./errors.js";

export type AiResult<T> = { ok: true; data: T } | { ok: false; error: AiError };

export function aiSuccess<T>(data: T): AiResult<T> {
  return { ok: true, data };
}

export function aiFailure(error: AiError): AiResult<never> {
  return { ok: false, error };
}
