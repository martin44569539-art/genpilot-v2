import { describe, expect, it } from "vitest";
import {
  buildLoginRedirect,
  decideNavigation,
  hasSessionCookie,
  isPublicRoute,
  isSessionCookieName,
  isSessionExpired,
  permissionForRoute,
  sanitizeRedirectPath,
} from "@genpilot/security";

describe("decideNavigation without a session", () => {
  it("sends a private page to the login form and keeps the target", () => {
    const decision = decideNavigation({ pathname: "/settings", authenticated: false });
    expect(decision).toEqual({ action: "redirect", location: "/login?next=%2Fsettings" });
  });

  it("answers an API call with 401 instead of a redirect", () => {
    expect(decideNavigation({ pathname: "/api/v1/me", authenticated: false })).toEqual({
      action: "deny",
      status: 401,
      reason: "unauthenticated",
    });
  });

  it("lets the login and recovery pages through", () => {
    for (const pathname of ["/login", "/recuperar", "/restablecer", "/auth/callback"]) {
      expect(decideNavigation({ pathname, authenticated: false })).toEqual({ action: "allow" });
    }
  });

  it("lets the public health endpoint through", () => {
    expect(decideNavigation({ pathname: "/api/v1/health", authenticated: false })).toEqual({
      action: "allow",
    });
  });

  it("keeps the query string of the blocked page", () => {
    expect(decideNavigation({ pathname: "/chats", search: "?id=3", authenticated: false })).toEqual(
      {
        action: "redirect",
        location: "/login?next=%2Fchats%3Fid%3D3",
      },
    );
  });
});

describe("decideNavigation with a session", () => {
  it("allows every private page", () => {
    for (const pathname of ["/", "/settings", "/api/v1/me", "/api/v1/projects/1"]) {
      expect(decideNavigation({ pathname, authenticated: true })).toEqual({ action: "allow" });
    }
  });

  it("moves a signed-in user away from the login form", () => {
    expect(decideNavigation({ pathname: "/login", authenticated: true })).toEqual({
      action: "redirect",
      location: "/",
    });
  });

  it("treats a trailing slash as the same route", () => {
    expect(decideNavigation({ pathname: "/settings/", authenticated: false })).toEqual({
      action: "redirect",
      location: "/login?next=%2Fsettings",
    });
  });
});

describe("route visibility", () => {
  it("knows which routes are public", () => {
    expect(isPublicRoute("/login")).toBe(true);
    expect(isPublicRoute("/login/help")).toBe(true);
    expect(isPublicRoute("/logins")).toBe(false);
    expect(isPublicRoute("/")).toBe(false);
    expect(isPublicRoute("/api/v1/health")).toBe(true);
    expect(isPublicRoute("/api/v1/me")).toBe(false);
  });

  it("knows the permission a page needs", () => {
    expect(permissionForRoute("/settings")).toBe("settings:read");
    expect(permissionForRoute("/")).toBeNull();
  });
});

describe("sanitizeRedirectPath", () => {
  it("keeps a relative path", () => {
    expect(sanitizeRedirectPath("/settings")).toBe("/settings");
    expect(sanitizeRedirectPath("/chats?id=2")).toBe("/chats?id=2");
  });

  it("refuses a path that leaves the site", () => {
    expect(sanitizeRedirectPath("//evil.example")).toBe("/");
    expect(sanitizeRedirectPath("https://evil.example")).toBe("/");
    expect(sanitizeRedirectPath("\\\\evil.example")).toBe("/");
    expect(sanitizeRedirectPath("/\\evil.example")).toBe("/");
    expect(sanitizeRedirectPath(null)).toBe("/");
  });

  it("refuses to loop back to the access screens", () => {
    expect(sanitizeRedirectPath("/login")).toBe("/");
    expect(sanitizeRedirectPath("/login?next=/settings")).toBe("/");
    expect(sanitizeRedirectPath("/recuperar")).toBe("/");
  });

  it("builds an encoded login redirect", () => {
    expect(buildLoginRedirect("/settings")).toBe("/login?next=%2Fsettings");
  });
});

describe("session helpers", () => {
  it("recognises Supabase session cookies", () => {
    expect(isSessionCookieName("sb-mqvcbbmgeuzyyzldqqkf-auth-token")).toBe(true);
    expect(isSessionCookieName("sb-mqvcbbmgeuzyyzldqqkf-auth-token.0")).toBe(true);
    expect(isSessionCookieName("sb-mqvcbbmgeuzyyzldqqkf-auth-tokenx")).toBe(false);
    expect(isSessionCookieName("genpilot.theme")).toBe(false);
  });

  it("finds a session cookie in a list", () => {
    expect(hasSessionCookie(["genpilot.theme", "sb-abcdefghij-auth-token.1"])).toBe(true);
    expect(hasSessionCookie(["genpilot.theme"])).toBe(false);
  });

  it("expires a session at its deadline", () => {
    expect(isSessionExpired(1000, 999)).toBe(false);
    expect(isSessionExpired(1000, 1000)).toBe(true);
    expect(isSessionExpired(1000, 1001)).toBe(true);
  });
});
