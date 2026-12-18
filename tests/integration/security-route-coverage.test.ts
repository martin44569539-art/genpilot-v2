import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  PUBLIC_API_ROUTES,
  PUBLIC_PAGES,
  decideNavigation,
  isPublicRoute,
  routeVisibility,
} from "@genpilot/security";

const appDirectory = fileURLToPath(new URL("../../apps/web/app", import.meta.url));

/** Reads the App Router tree and returns one path per page and route handler. */
function collectRoutes(directory: string, pathname = "", routes: string[] = []): string[] {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      const isGroup = entry.name.startsWith("(") && entry.name.endsWith(")");
      const next = isGroup ? pathname : `${pathname}/${entry.name}`;
      collectRoutes(join(directory, entry.name), next, routes);
      continue;
    }
    if (entry.name === "page.tsx" || entry.name === "route.ts") {
      routes.push(pathname === "" ? "/" : pathname);
    }
  }
  return routes;
}

const routes = collectRoutes(appDirectory).sort();

describe("every app route is accounted for", () => {
  it("finds the routes of the app", () => {
    expect(routes.length).toBeGreaterThan(3);
  });

  it("blocks every route that is not on the public list", () => {
    for (const route of routes) {
      if (isPublicRoute(route)) continue;
      const decision = decideNavigation({ pathname: route, authenticated: false });
      expect(decision.action, `${route} must not be reachable without a session`).not.toBe("allow");
    }
  });

  it("keeps the public list exact: no extra entry, no missing entry", () => {
    const publicRoutes = routes.filter((route) => isPublicRoute(route)).sort();
    expect(publicRoutes).toEqual([...PUBLIC_PAGES, ...PUBLIC_API_ROUTES].sort());
  });

  it("declares the protected routes and nothing else", () => {
    const protectedRoutes = routes.filter((route) => routeVisibility(route) === "protected");
    expect(protectedRoutes).toEqual([
      "/",
      "/api/v1/attachments",
      "/api/v1/conversations",
      "/api/v1/conversations/[conversationId]",
      "/api/v1/conversations/[conversationId]/messages",
      "/api/v1/conversations/[conversationId]/messages/[messageId]",
      "/api/v1/me",
      "/biblioteca",
      "/biblioteca/[itemId]",
      "/chat",
      "/datos",
      "/espacio",
      "/proyectos",
      "/proyectos/[projectId]",
      "/settings",
    ]);
  });

  it("answers an anonymous API call with 401, never with a page", () => {
    for (const route of routes) {
      if (!route.startsWith("/api/") || isPublicRoute(route)) continue;
      expect(decideNavigation({ pathname: route, authenticated: false })).toMatchObject({
        action: "deny",
        status: 401,
      });
    }
  });
});
