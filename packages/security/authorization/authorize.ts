import type { Permission } from "../permissions/permissions";
import { roleHasPermission, type Role } from "../permissions/roles";
import type { SessionUser } from "../sessions/session";

export type AccessDecision =
  | { allowed: true; role: Role }
  | { allowed: false; reason: "unauthenticated" }
  | { allowed: false; reason: "forbidden"; requiredPermission: Permission };

/**
 * The single authorization rule: a session, a role, a permission.
 * A page or a handler asks before it reads or writes.
 */
export function authorize(user: SessionUser | null, permission: Permission): AccessDecision {
  if (!user) return { allowed: false, reason: "unauthenticated" };
  if (!user.role || !roleHasPermission(user.role, permission)) {
    return { allowed: false, reason: "forbidden", requiredPermission: permission };
  }
  return { allowed: true, role: user.role };
}
