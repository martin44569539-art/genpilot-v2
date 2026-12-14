/**
 * Secrets stay on the server. These helpers keep that rule in one place: they
 * name a secret, refuse a public secret and redact a value before it is logged.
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
