import type { Role } from "../permissions/roles";

/** The signed-in actor as the app knows it after a session is verified. */
export type SessionUser = {
  id: string;
  email: string;
  role: Role | null;
};

/** Seven days. Supabase refreshes the token inside this window. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export const SESSION_MAX_AGE_MS = SESSION_MAX_AGE_SECONDS * 1000;

export function isSessionExpired(expiresAt: number, now: number = Date.now()): boolean {
  return expiresAt <= now;
}

/**
 * Supabase names its session cookies `sb-<project-ref>-auth-token` and splits
 * long values into `<name>.0`, `<name>.1`, ... This helper recognises them
 * without importing the provider.
 */
const AUTH_COOKIE_PATTERN = /^sb-[a-z0-9-]+-auth-token(\.\d+)?$/;

export function isSessionCookieName(name: string): boolean {
  return AUTH_COOKIE_PATTERN.test(name);
}

export function hasSessionCookie(names: readonly string[]): boolean {
  return names.some(isSessionCookieName);
}
