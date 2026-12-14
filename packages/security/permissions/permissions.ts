/**
 * The full catalog of permissions. A role grants a subset of these.
 * Add a permission here first, then grant it in `roles.ts`.
 */
export const PERMISSIONS = [
  "chat:read",
  "chat:write",
  "settings:read",
  "settings:write",
  "audit:read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export function isPermission(value: string): value is Permission {
  return (PERMISSIONS as readonly string[]).includes(value);
}
