/**
 * Secrets stay on the server. These helpers keep that rule in one place: they
 * name a secret, refuse a public secret, check a service-role key and redact a
 * value before it is logged.
 */

export const PUBLIC_ENV_PREFIX = "NEXT_PUBLIC_";

export const SERVER_ONLY_KEYS = ["SUPABASE_SERVICE_ROLE_KEY"] as const;

const SECRET_MARKERS = ["SECRET", "SERVICE_ROLE", "PRIVATE_KEY", "PASSWORD", "API_KEY"];

export function isSecretName(name: string): boolean {
  const upper = name.toUpperCase();
  if ((SERVER_ONLY_KEYS as readonly string[]).includes(upper)) return true;
  return SECRET_MARKERS.some((marker) => upper.includes(marker));
}

/** A secret exposed as `NEXT_PUBLIC_*` reaches the browser. Never allow it. */
export function findPublicSecretNames(names: readonly string[]): string[] {
  return names.filter(
    (name) => name.toUpperCase().startsWith(PUBLIC_ENV_PREFIX) && isSecretName(name),
  );
}

/** Throws when the process holds a public secret. Run it at startup. */
export function assertSafeEnvironment(names: readonly string[]): void {
  const violations = findPublicSecretNames(names);
  if (violations.length > 0) {
    throw new Error(
      `A secret value must not use the ${PUBLIC_ENV_PREFIX} prefix: ${violations.join(", ")}`,
    );
  }
}

/** A Supabase secret key of the new form starts with this prefix. */
const SECRET_KEY_PREFIX = "sb_secret_";

/** The role a legacy service-role JWT carries in its payload. */
const SERVICE_ROLE = "service_role";

export type ServiceRoleKeyProblem = "missing" | "malformed" | "not_service_role";

/** Reads the payload of a JWT without a library and without checking the signature. */
function readJwtPayload(key: string): Record<string, unknown> | null {
  const parts = key.split(".");
  if (parts.length !== 3) return null;

  const payload = parts[1];
  if (!payload) return null;

  try {
    const decode = globalThis.atob;
    if (typeof decode !== "function") return null;

    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padding = "=".repeat((4 - (base64.length % 4)) % 4);
    const parsed: unknown = JSON.parse(decode(base64 + padding));
    if (typeof parsed !== "object" || parsed === null) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Returns null when the value could be a service-role key, or the reason it
 * cannot. A key from another project passes this check: only a live request
 * proves the project. This catches a placeholder, a publishable key and a
 * truncated paste before they reach the data layer.
 */
export function checkServiceRoleKey(
  value: string | null | undefined,
): ServiceRoleKeyProblem | null {
  const key = value?.trim() ?? "";
  if (!key) return "missing";

  if (key.startsWith(SECRET_KEY_PREFIX)) {
    return key.length > SECRET_KEY_PREFIX.length ? null : "malformed";
  }

  const payload = readJwtPayload(key);
  if (!payload) return "malformed";
  return payload.role === SERVICE_ROLE ? null : "not_service_role";
}
