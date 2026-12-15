import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  addWorkspaceMember,
  createApplication,
  createProject,
  createWorkspace,
  deleteProject,
  getProfile,
  getProject,
  listAuditEvents,
  listOperators,
  listProjects,
  listWorkspaces,
  recordAuditEvent,
  setConfiguration,
  updateProfile,
  updateProject,
  updateWorkspace,
  upsertOperator,
  type DatabaseResult,
} from "@genpilot/database";
import { createTestDatabase, type TestDatabase } from "../helpers/database";

const OWNER = "10000000-0000-4000-8000-000000000001";
const EDITOR = "10000000-0000-4000-8000-000000000002";
const VIEWER = "10000000-0000-4000-8000-000000000003";
const OUTSIDER = "10000000-0000-4000-8000-000000000004";

function expectOk<T>(result: DatabaseResult<T>): T {
  if (!result.ok) throw new Error(`Expected ok, got ${result.error.code}: ${result.error.message}`);
  return result.data;
}

function expectError<T>(result: DatabaseResult<T>, code: string): void {
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe(code);
}

let db: TestDatabase;
let workspaceId = "";
let projectId = "";
let applicationId = "";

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
  await addUser(OUTSIDER, "outsider@test.local");

  await db.asUser(OWNER);
  const workspace = expectOk(
    await createWorkspace(db.client, { name: "Alpha", slug: "alpha", createdBy: OWNER }),
  );
  workspaceId = workspace.id;
  expectOk(await addWorkspaceMember(db.client, { workspaceId, userId: EDITOR, role: "editor" }));
  expectOk(await addWorkspaceMember(db.client, { workspaceId, userId: VIEWER, role: "viewer" }));

  const project = expectOk(
    await createProject(db.client, {
      workspaceId,
      name: "Alpha project",
      slug: "alpha-project",
      createdBy: OWNER,
    }),
  );
  projectId = project.id;

  const application = expectOk(
    await createApplication(db.client, {
      projectId,
      name: "Alpha app",
      slug: "alpha-app",
      createdBy: OWNER,
    }),
  );
  applicationId = application.id;

  expectOk(
    await setConfiguration(db.client, {
      applicationId,
      environment: "development",
      key: "APP_TITLE",
      value: { text: "Alpha" },
      createdBy: OWNER,
    }),
  );

  await db.asService();
  await db.query("update public.profiles set role = 'operator' where id = $1", [OWNER]);
  expectOk(await upsertOperator(db.client, { userId: OWNER, email: "owner@test.local" }));
});

afterAll(async () => {
  await db.close();
});

describe("tenant isolation", () => {
  it("hides every record from a user outside the workspace", async () => {
    await db.asUser(OUTSIDER);

    expect(expectOk(await listWorkspaces(db.client))).toEqual([]);
    expect(expectOk(await listProjects(db.client, workspaceId))).toEqual([]);
    expect(expectOk(await getProject(db.client, projectId))).toBeNull();

    const own = expectOk(await getProfile(db.client, OUTSIDER));
    expect(own?.email).toBe("outsider@test.local");
    expect(expectOk(await getProfile(db.client, OWNER))).toBeNull();
  });

  it("refuses a write into a workspace the user does not belong to", async () => {
    await db.asUser(OUTSIDER);
    const result = await createProject(db.client, {
      workspaceId,
      name: "Evil",
      slug: "evil",
      createdBy: OUTSIDER,
    });
    expectError(result, "forbidden");
  });
});

describe("workspace roles", () => {
  it("lets an editor write content but not change the workspace", async () => {
    await db.asUser(EDITOR);

    expect(expectOk(await listWorkspaces(db.client))).toHaveLength(1);
    expect(expectOk(await getProject(db.client, projectId))?.name).toBe("Alpha project");

    const project = expectOk(
      await createProject(db.client, {
        workspaceId,
        name: "Editor project",
        slug: "editor-project",
        createdBy: EDITOR,
      }),
    );
    const renamed = expectOk(await updateProject(db.client, project.id, { name: "Renamed" }));
    expect(renamed.name).toBe("Renamed");

    expectError(await updateWorkspace(db.client, workspaceId, { name: "Hijacked" }), "not_found");
    expectError(
      await addWorkspaceMember(db.client, { workspaceId, userId: OUTSIDER, role: "viewer" }),
      "forbidden",
    );

    const deleted = expectOk(await deleteProject(db.client, project.id));
    expect(deleted).toBe(false);
  });

  it("lets a viewer read but not write", async () => {
    await db.asUser(VIEWER);

    expect(expectOk(await listProjects(db.client, workspaceId)).length).toBeGreaterThan(0);

    expectError(
      await createProject(db.client, {
        workspaceId,
        name: "Viewer project",
        slug: "viewer-project",
        createdBy: VIEWER,
      }),
      "forbidden",
    );
    expectError(await updateProject(db.client, projectId, { name: "Nope" }), "not_found");
  });

  it("lets an owner delete a project", async () => {
    await db.asUser(OWNER);
    const project = expectOk(
      await createProject(db.client, {
        workspaceId,
        name: "Temporary",
        slug: "temporary",
        createdBy: OWNER,
      }),
    );
    expect(expectOk(await deleteProject(db.client, project.id))).toBe(true);
  });
});

describe("profiles and operators", () => {
  it("lets a user edit only their own display name", async () => {
    await db.asUser(EDITOR);
    const updated = expectOk(await updateProfile(db.client, EDITOR, { displayName: "Editor" }));
    expect(updated.displayName).toBe("Editor");

    const other = await updateProfile(db.client, OWNER, { displayName: "Nope" });
    expectError(other, "not_found");
  });

  it("shows the operator list only to an operator", async () => {
    await db.asUser(EDITOR);
    expect(expectOk(await listOperators(db.client))).toEqual([]);

    await db.asUser(OWNER);
    const operators = expectOk(await listOperators(db.client));
    expect(operators.map((operator) => operator.email)).toEqual(["owner@test.local"]);
    expect(expectOk(await getProfile(db.client, EDITOR))?.displayName).toBe("Editor");
  });
});

describe("audit trail", () => {
  it("accepts an event from its own actor and hides it from outsiders", async () => {
    await db.asUser(EDITOR);
    const event = expectOk(
      await recordAuditEvent(db.client, {
        workspaceId,
        actorId: EDITOR,
        action: "project.updated",
        entityType: "project",
        entityId: projectId,
        metadata: { source: "test" },
      }),
    );
    expect(event.actorId).toBe(EDITOR);

    expectError(
      await recordAuditEvent(db.client, {
        workspaceId,
        actorId: OWNER,
        action: "project.updated",
        entityType: "project",
        entityId: projectId,
      }),
      "forbidden",
    );

    expect(expectOk(await listAuditEvents(db.client, workspaceId))).toHaveLength(1);

    await db.asUser(OUTSIDER);
    expect(expectOk(await listAuditEvents(db.client, workspaceId))).toEqual([]);
  });

  it("is append-only for authenticated users", async () => {
    await db.asUser(EDITOR);
    const events = expectOk(await listAuditEvents(db.client, workspaceId));
    const first = events[0];
    expect(first).toBeTruthy();
    if (!first) return;

    expectError(await db.client.delete("audit_events", { id: first.id }), "forbidden");
    expectError(
      await db.client.update("audit_events", { id: first.id }, { action: "tampered.event" }),
      "forbidden",
    );
  });
});

describe("storage objects", () => {
  it("lets a writer upload inside the workspace folder only", async () => {
    await db.asUser(EDITOR);
    const ownPath = `${workspaceId}/artifacts/${applicationId}/index.html`;
    await db.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [
      "artifacts",
      ownPath,
    ]);
    await db.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [
      "library",
      `${workspaceId}/library/item/logo.png`,
    ]);

    await expect(
      db.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [
        "artifacts",
        "not-a-workspace/file.txt",
      ]),
    ).rejects.toThrow();
  });

  it("blocks uploads from an outsider and from a viewer", async () => {
    const path = `${workspaceId}/artifacts/${applicationId}/secret.txt`;

    await db.asUser(OUTSIDER);
    await expect(
      db.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [
        "artifacts",
        path,
      ]),
    ).rejects.toThrow();
    expect(await db.query("select id from storage.objects")).toEqual([]);

    await db.asUser(VIEWER);
    await expect(
      db.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [
        "artifacts",
        path,
      ]),
    ).rejects.toThrow();

    const visible = await db.query<{ name: string }>(
      "select name from storage.objects order by name",
    );
    expect(visible.length).toBe(2);
  });
});
