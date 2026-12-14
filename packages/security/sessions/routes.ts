import type { Permission } from "../permissions/permissions";

/**
 * Routes reachable without a session. Every other route is private.
 * Keep this list in sync with `docs/architecture/security.md`; the integration
 * test `security-route-coverage.test.ts` fails when it is not.
 */
export const PUBLIC_PAGES = ["/login", "/recuperar", "/restablecer", "/auth/callback"] as const;

export const PUBLIC_API_ROUTES = ["/api/v1/health"] as const;

/** Pages that a signed-in user must not see. */
export const SIGNED_OUT_ONLY_PAGES = ["/login", "/recuperar"] as const;

export const LOGIN_PATH = "/login";

export type RouteVisibility = "public" | "protected";

export function normalizePath(pathname: string): string {
  const [path] = pathname.split("?");
  const withoutSlash = (path ?? "/").replace(/\/+$/, "");
  return withoutSlash === "" ? "/" : withoutSlash;
}

function matchesRoute(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}

export function isApiRoute(pathname: string): boolean {
  return normalizePath(pathname).startsWith("/api/");
}

export function isPublicRoute(pathname: string): boolean {
  const path = normalizePath(pathname);
  return [...PUBLIC_PAGES, ...PUBLIC_API_ROUTES].some((route) => matchesRoute(path, route));
}

export function isSignedOutOnlyPage(pathname: string): boolean {
  const path = normalizePath(pathname);
  return SIGNED_OUT_ONLY_PAGES.some((route) => matchesRoute(path, route));
}

export function routeVisibility(pathname: string): RouteVisibility {
  return isPublicRoute(pathname) ? "public" : "protected";
}

/**
 * The permission a page needs. A page without an entry only needs a session.
 * A server component asks for it with `authorize()`, not the proxy.
 */
const ROUTE_PERMISSIONS: ReadonlyArray<{ route: string; permission: Permission }> = [
  { route: "/settings", permission: "settings:read" },
];

export function permissionForRoute(pathname: string): Permission | null {
  const path = normalizePath(pathname);
  const entry = ROUTE_PERMISSIONS.find((candidate) => matchesRoute(path, candidate.route));
  return entry ? entry.permission : null;
}
