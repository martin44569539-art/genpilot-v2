import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addWorkspaceMember, createWorkspace, getProject, getWorkspace } from "@genpilot/database";
import {
  createApplication,
  createProject,
  deleteApplication,
  deleteProject,
  getProjectDetails,
  getWorkspaceOverview,
  listProjectApplications,
  listWorkspaceProjects,
  updateApplication,
  updateProject,
  updateWorkspaceSettings,
} from "@genpilot/project-manager";
import { createTestDatabase, type TestDatabase } from "../helpers/database";

const OWNER = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const EDITOR = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const VIEWER = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

let db: TestDatabase;
let workspaceId = "";

async function addUser(id: string, email: string): Promise<void> {
  await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [
    id,
    email,
    JSON.stringify({ display_name: email.split("@")[0] }),
  ]);
}

beforeAll(async () => {
  db = await createTestDatabase();
  await addUser(OWNER, "owner@test.local");
  await addUser(EDITOR, "editor@test.local");
  await addUser(VIEWER, "viewer@test.local");

  await db.asUser(OWNER);
  const workspace = await createWorkspace(db.client, {
    name: "Test Workspace",
    slug: "test-workspace",
    createdBy: OWNER,
  });
  if (!workspace.ok) throw new Error(`Workspace setup failed: ${workspace.error.code}`);
  workspaceId = workspace.data.id;

  const editorMember = await addWorkspaceMember(db.client, {
    workspaceId,
    userId: EDITOR,
    role: "editor",
  });
  if (!editorMember.ok) throw new Error("Editor setup failed");
  const viewerMember = await addWorkspaceMember(db.client, {
    workspaceId,
    userId: VIEWER,
    role: "viewer",
  });
  if (!viewerMember.ok) throw new Error("Viewer setup failed");
});

afterAll(async () => {
  await db.close();
});

describe("project-manager", () => {
  it("rejects invalid project input before writing", async () => {
    await db.asUser(OWNER);
    const result = await createProject(db.client, {
      workspaceId,
      name: "x",
      slug: "Bad Slug",
      description: "d".repeat(501),
      createdBy: OWNER,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("validation");
      const fields = (result.error.issues ?? []).map((issue) => issue.field);
      expect(fields).toContain("name");
      expect(fields).toContain("slug");
      expect(fields).toContain("description");
    }

    const list = await listWorkspaceProjects(db.client, workspaceId);
    expect(list.ok && list.data.some((item) => item.name === "x")).toBe(false);
  });

  it("creates, reads, searches, updates and deletes a project across sessions", async () => {
    await db.asUser(OWNER);
    const created = await createProject(db.client, {
      workspaceId,
      name: "Landing del estudio",
      description: "Sitio principal",
      createdBy: OWNER,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.data.slug).toBe("landing-del-estudio");
    expect(created.data.status).toBe("active");
    const projectId = created.data.id;

    // A new session reads the same row.
    await db.asUser(OWNER);
    const reopened = await getProjectDetails(db.client, projectId);
    expect(reopened.ok && reopened.data.name).toBe("Landing del estudio");

    const searched = await listWorkspaceProjects(db.client, workspaceId, { query: "estudio" });
    expect(searched.ok && searched.data.map((item) => item.id)).toContain(projectId);

    const archivedOnly = await listWorkspaceProjects(db.client, workspaceId, {
      status: "archived",
    });
    expect(archivedOnly.ok && archivedOnly.data.some((item) => item.id === projectId)).toBe(false);

    const updated = await updateProject(db.client, {
      projectId,
      name: "Landing v2",
      slug: "landing-v2",
      description: "Sitio renovado",
      status: "archived",
    });
    expect(updated.ok).toBe(true);
    if (updated.ok) {
      expect(updated.data.name).toBe("Landing v2");
      expect(updated.data.slug).toBe("landing-v2");
      expect(updated.data.status).toBe("archived");
    }

    const archived = await listWorkspaceProjects(db.client, workspaceId, { status: "archived" });
    expect(archived.ok && archived.data.map((item) => item.id)).toContain(projectId);

    const invalidStatus = await updateProject(db.client, { projectId, status: "deleted" });
    expect(invalidStatus.ok).toBe(false);

    const removed = await deleteProject(db.client, projectId);
    expect(removed.ok).toBe(true);

    await db.asUser(OWNER);
    const afterDelete = await getProject(db.client, projectId);
    expect(afterDelete.ok && afterDelete.data).toBeNull();
  });

  it("manages applications inside a project", async () => {
    await db.asUser(OWNER);
    const project = await createProject(db.client, {
      workspaceId,
      name: "App project",
      createdBy: OWNER,
    });
    if (!project.ok) throw new Error(project.error.message);
    const projectId = project.data.id;

    const application = await createApplication(db.client, {
      projectId,
      name: "Web pública",
      createdBy: OWNER,
    });
    expect(application.ok).toBe(true);
    if (!application.ok) return;
    expect(application.data.slug).toBe("web-publica");
    expect(application.data.framework).toBe("next");

    const updated = await updateApplication(db.client, {
      applicationId: application.data.id,
      name: "Web v2",
      slug: "web-v2",
      framework: "react",
      status: "ready",
    });
    expect(updated.ok).toBe(true);
    if (updated.ok) {
      expect(updated.data.name).toBe("Web v2");
      expect(updated.data.framework).toBe("react");
      expect(updated.data.status).toBe("ready");
    }

    const listed = await listProjectApplications(db.client, projectId);
    expect(listed.ok && listed.data.map((item) => item.id)).toEqual([application.data.id]);

    const removed = await deleteApplication(db.client, application.data.id);
    expect(removed.ok).toBe(true);
    const afterDelete = await listProjectApplications(db.client, projectId);
    expect(afterDelete.ok && afterDelete.data).toEqual([]);
  });

  it("updates workspace settings only for the owner", async () => {
    await db.asUser(OWNER);
    const overview = await getWorkspaceOverview(db.client, workspaceId, OWNER);
    expect(overview.ok).toBe(true);
    if (overview.ok) {
      expect(overview.data.role).toBe("owner");
      expect(overview.data.members.length).toBe(3);
    }

    const updated = await updateWorkspaceSettings(db.client, {
      workspaceId,
      actorId: OWNER,
      name: "Espacio renovado",
      slug: "espacio-renovado",
    });
    expect(updated.ok).toBe(true);

    await db.asUser(OWNER);
    const reloaded = await getWorkspace(db.client, workspaceId);
    expect(reloaded.ok && reloaded.data?.name).toBe("Espacio renovado");

    const invalid = await updateWorkspaceSettings(db.client, {
      workspaceId,
      actorId: OWNER,
      name: "Espacio",
      slug: "Bad Slug",
    });
    expect(invalid.ok).toBe(false);

    await db.asUser(EDITOR);
    const editorUpdate = await updateWorkspaceSettings(db.client, {
      workspaceId,
      actorId: EDITOR,
      name: "Otro",
      slug: "otro",
    });
    expect(editorUpdate.ok).toBe(false);
    if (!editorUpdate.ok) expect(editorUpdate.error.code).toBe("forbidden");

    await db.asUser(VIEWER);
    const viewerOverview = await getWorkspaceOverview(db.client, workspaceId, VIEWER);
    expect(viewerOverview.ok && viewerOverview.data.role).toBe("viewer");
    const viewerCreate = await createProject(db.client, {
      workspaceId,
      name: "No permitido",
      createdBy: VIEWER,
    });
    expect(viewerCreate.ok).toBe(false);
    if (!viewerCreate.ok) expect(viewerCreate.error.code).toBe("forbidden");
  });

  it("lets an editor create a project but not delete it", async () => {
    await db.asUser(EDITOR);
    const created = await createProject(db.client, {
      workspaceId,
      name: "Proyecto del editor",
      createdBy: EDITOR,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const removed = await deleteProject(db.client, created.data.id);
    expect(removed.ok).toBe(false);

    await db.asUser(OWNER);
    const ownerDelete = await deleteProject(db.client, created.data.id);
    expect(ownerDelete.ok).toBe(true);
  });
});
