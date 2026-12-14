import type { Permission } from "./permissions";

export const ROLES = ["owner", "operator", "viewer"] as const;

export type Role = (typeof ROLES)[number];

/**
 * A role grants permissions. Nothing else does.
 * `owner` is the private operator account; the other roles exist for later
 * phases and already have a defined limit.
 */
const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  owner: ["chat:read", "chat:write", "settings:read", "settings:write", "audit:read"],
  operator: ["chat:read", "chat:write", "settings:read"],
  viewer: ["chat:read"],
};

export const DEFAULT_ROLE: Role = "owner";

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function permissionsForRole(role: Role): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
