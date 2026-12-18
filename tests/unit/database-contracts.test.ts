import { describe, expect, it } from "vitest";
import {
  LIBRARY_MIME_TYPES,
  MIGRATIONS,
  POLICY_MATRIX,
  RELATIONS,
  STORAGE_BUCKETS,
  STORAGE_LIMITS,
  TABLE_DOMAINS,
  TABLE_NAMES,
  artifactStoragePath,
  buildStoragePath,
  databaseFailure,
  isWorkspaceStoragePath,
  libraryStoragePath,
  mapDatabaseErrorCode,
} from "@genpilot/database";

const WORKSPACE = "33333333-3333-4333-8333-333333333333";

describe("storage paths", () => {
  it("starts every path with the workspace id", () => {
    expect(buildStoragePath(WORKSPACE, "artifacts", "app", "index.html")).toBe(
      `${WORKSPACE}/artifacts/app/index.html`,
    );
    expect(isWorkspaceStoragePath(`${WORKSPACE}/file.txt`)).toBe(true);
  });

  it("builds artifact and library paths under their own folder", () => {
    expect(artifactStoragePath(WORKSPACE, "app-1", "bundle.zip")).toBe(
      `${WORKSPACE}/artifacts/app-1/bundle.zip`,
    );
    expect(libraryStoragePath(WORKSPACE, "item-1", "logo.png")).toBe(
      `${WORKSPACE}/library/item-1/logo.png`,
    );
  });

  it("rejects a path without a workspace id or with a traversal segment", () => {
    expect(() => buildStoragePath("not-a-uuid", "file.txt")).toThrow();
    expect(() => buildStoragePath(WORKSPACE)).toThrow();
    expect(() => buildStoragePath(WORKSPACE, "..", "secret")).toThrow();
    expect(() => buildStoragePath(WORKSPACE, "/absolute")).toThrow();
    expect(isWorkspaceStoragePath("not-a-workspace/file.txt")).toBe(false);
  });

  it("declares private buckets with limits", () => {
    expect(Object.values(STORAGE_BUCKETS).sort()).toEqual(["artifacts", "attachments", "library"]);
    expect(STORAGE_LIMITS.artifacts).toBeGreaterThan(STORAGE_LIMITS.library);
    expect(LIBRARY_MIME_TYPES).toContain("image/png");
  });
});

describe("schema catalog", () => {
  it("assigns every table to one domain", () => {
    for (const table of TABLE_NAMES) {
      expect(TABLE_DOMAINS[table]).toBeTruthy();
    }
  });

  it("registers every table in exactly one migration", () => {
    const migrated = MIGRATIONS.flatMap((migration) => migration.tables);
    expect([...migrated].sort()).toEqual([...TABLE_NAMES].sort());
    expect(new Set(MIGRATIONS.map((migration) => migration.file)).size).toBe(MIGRATIONS.length);
  });

  it("lists a policy rule for each table and operation", () => {
    for (const table of TABLE_NAMES) {
      const rules = POLICY_MATRIX[table];
      expect(Object.keys(rules).sort()).toEqual(["delete", "insert", "select", "update"]);
    }
    expect(POLICY_MATRIX.audit_events.update).toBe("none");
    expect(POLICY_MATRIX.audit_events.delete).toBe("none");
  });

  it("points every relation at a known table and column", () => {
    for (const relation of RELATIONS) {
      expect(TABLE_NAMES).toContain(relation.table);
      if (relation.referencesTable !== "auth.users") {
        expect(TABLE_NAMES).toContain(relation.referencesTable);
      }
      expect(relation.column).toMatch(/^[a-z_]+$/);
    }
  });
});

describe("error mapping", () => {
  it("maps provider codes to stable codes", () => {
    expect(mapDatabaseErrorCode("23505")).toBe("conflict");
    expect(mapDatabaseErrorCode("23503")).toBe("invalid");
    expect(mapDatabaseErrorCode("42501")).toBe("forbidden");
    expect(mapDatabaseErrorCode("PGRST116")).toBe("not_found");
    expect(mapDatabaseErrorCode("08006")).toBe("unavailable");
    expect(mapDatabaseErrorCode("something-else")).toBe("unknown");
    expect(mapDatabaseErrorCode(undefined)).toBe("unknown");
  });

  it("returns a message that names no table or provider", () => {
    const failure = databaseFailure("conflict");
    expect(failure.ok).toBe(false);
    expect(failure.error.code).toBe("conflict");
    expect(failure.error.message).not.toMatch(/postgres|table|column/i);
  });
});
