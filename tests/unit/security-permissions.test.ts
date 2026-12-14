import { describe, expect, it } from "vitest";
import {
  PERMISSIONS,
  authorize,
  isPermission,
  isRole,
  permissionsForRole,
  roleHasPermission,
} from "@genpilot/security";

const owner = { id: "u_1", email: "operator@example.com", role: "owner" as const };
const operator = { id: "u_2", email: "operator@example.com", role: "operator" as const };
const viewer = { id: "u_3", email: "operator@example.com", role: "viewer" as const };

describe("permissions", () => {
  it("gives the owner every permission", () => {
    for (const permission of PERMISSIONS) {
      expect(roleHasPermission("owner", permission)).toBe(true);
    }
  });

  it("stops the viewer from writing", () => {
    expect(roleHasPermission("viewer", "chat:read")).toBe(true);
    expect(roleHasPermission("viewer", "chat:write")).toBe(false);
    expect(roleHasPermission("viewer", "settings:write")).toBe(false);
  });

  it("stops the operator from reading the audit trail", () => {
    expect(roleHasPermission("operator", "audit:read")).toBe(false);
    expect(permissionsForRole("operator")).not.toContain("audit:read");
  });

  it("rejects an unknown role or permission", () => {
    expect(isRole("admin")).toBe(false);
    expect(isPermission("root:everything")).toBe(false);
  });
});

describe("authorize", () => {
  it("denies an anonymous caller", () => {
    expect(authorize(null, "chat:read")).toEqual({ allowed: false, reason: "unauthenticated" });
  });

  it("denies a session without a role", () => {
    const decision = authorize(
      { id: "u_4", email: "operator@example.com", role: null },
      "chat:read",
    );
    expect(decision).toEqual({
      allowed: false,
      reason: "forbidden",
      requiredPermission: "chat:read",
    });
  });

  it("denies a valid session that lacks the permission", () => {
    const decision = authorize(viewer, "settings:write");
    expect(decision.allowed).toBe(false);
    expect(decision).toEqual({
      allowed: false,
      reason: "forbidden",
      requiredPermission: "settings:write",
    });
  });

  it("allows a session that has the permission", () => {
    expect(authorize(owner, "settings:write")).toEqual({ allowed: true, role: "owner" });
    expect(authorize(operator, "chat:write")).toEqual({ allowed: true, role: "operator" });
  });
});
