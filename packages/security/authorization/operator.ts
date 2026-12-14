import { normalizeEmail } from "../validation/input";

/**
 * The product has one private operator account. The allowlist is read from the
 * environment (`OPERATOR_EMAILS`) and compared on the server only.
 */
export function parseOperatorAllowlist(value: string | null | undefined): string[] {
  if (!value) return [];
  const entries = value
    .split(/[,;\s]+/)
    .map((entry) => normalizeEmail(entry))
    .filter((entry) => entry.length > 0);
  return [...new Set(entries)];
}

export function isOperatorEmail(
  email: string | null | undefined,
  allowlist: readonly string[],
): boolean {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  return allowlist.some((entry) => normalizeEmail(entry) === normalized);
}
