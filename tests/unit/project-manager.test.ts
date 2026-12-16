import { describe, expect, it } from "vitest";
import {
  APPLICATION_STATUSES,
  PROJECT_STATUSES,
  filterProjects,
  isApplicationStatus,
  isProjectStatus,
} from "@genpilot/project-manager";
import type { Project } from "@genpilot/database";

function project(overrides: Partial<Project> & Pick<Project, "id" | "name">): Project {
  return {
    workspaceId: "33333333-3333-4333-8333-333333333333",
    slug: overrides.name.toLowerCase().replace(/\s+/g, "-"),
    description: "",
    status: "active",
    createdBy: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    createdAt: "2026-12-15T10:00:00.000Z",
    updatedAt: "2026-12-15T10:00:00.000Z",
    ...overrides,
  };
}

describe("project manager helpers", () => {
  it("accepts only the known statuses", () => {
    for (const status of PROJECT_STATUSES) expect(isProjectStatus(status)).toBe(true);
    expect(isProjectStatus("deleted")).toBe(false);
    for (const status of APPLICATION_STATUSES) expect(isApplicationStatus(status)).toBe(true);
    expect(isApplicationStatus("unknown")).toBe(false);
  });

  it("filters projects by text and status, newest update first", () => {
    const projects = [
      project({ id: "p1", name: "Landing del estudio", updatedAt: "2026-12-15T10:00:00.000Z" }),
      project({
        id: "p2",
        name: "Panel interno",
        description: "Panel de control",
        updatedAt: "2026-12-16T10:00:00.000Z",
      }),
      project({
        id: "p3",
        name: "Landing vieja",
        status: "archived",
        updatedAt: "2026-12-14T10:00:00.000Z",
      }),
    ];

    expect(filterProjects(projects).map((item) => item.id)).toEqual(["p2", "p1", "p3"]);
    expect(filterProjects(projects, { query: "landing" }).map((item) => item.id)).toEqual([
      "p1",
      "p3",
    ]);
    expect(filterProjects(projects, { status: "archived" }).map((item) => item.id)).toEqual(["p3"]);
    expect(
      filterProjects(projects, { query: "landing", status: "active" }).map((item) => item.id),
    ).toEqual(["p1"]);
    expect(filterProjects(projects, { query: "panel" }).map((item) => item.id)).toEqual(["p2"]);
    expect(filterProjects(projects, { query: "nada" })).toEqual([]);
  });
});
