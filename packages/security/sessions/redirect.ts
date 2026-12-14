import { LOGIN_PATH, normalizePath } from "./routes";

export const DEFAULT_REDIRECT = "/";

/**
 * Accepts a relative path only. A value that could leave the site
 * (`//host`, `http://host`, a backslash trick) becomes the fallback.
 */
export function sanitizeRedirectPath(
  value: string | null | undefined,
  fallback: string = DEFAULT_REDIRECT,
): string {
  if (typeof value !== "string") return fallback;
  const candidate = value.trim();
  if (!candidate.startsWith("/")) return fallback;
  if (candidate.startsWith("//")) return fallback;
  if (candidate.includes("\\")) return fallback;
  if (candidate.includes("\u0000")) return fallback;
  const path = normalizePath(candidate);
  if (path === LOGIN_PATH || path === "/recuperar") return fallback;
  return candidate;
}

/** The login URL that returns the user to the page they asked for. */
export function buildLoginRedirect(pathname: string, search = ""): string {
  const target = `${normalizePath(pathname)}${search}`;
  return `${LOGIN_PATH}?next=${encodeURIComponent(sanitizeRedirectPath(target))}`;
}
