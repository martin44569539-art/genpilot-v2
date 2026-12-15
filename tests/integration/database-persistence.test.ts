import { describe, expect, it } from "vitest";
import {
  addWorkspaceMember,
  appendMessage,
  artifactStoragePath,
  createApplication,
  createArtifact,
  createBuildRequest,
  createConversation,
  createDeployment,
  createExecutionJob,
  createLibraryItem,
  createProject,
  createWorkspace,
  deleteConfiguration,
  deleteWorkspace,
  getDeployment,
  getExecutionJob,
  getProfile,
  getProject,
  listApplications,
  listArtifacts,
  listAuditEvents,
  listBuildRequests,
  listConfigurations,
  listDeployments,
  listExecutionJobs,
  listLibraryItems,
  listMessages,
  listProjects,
  listWorkspaceMembers,
  recordAuditEvent,
  renameConversation,
  setConfiguration,
  updateApplication,
  updateBuildRequestStatus,
  updateDeploymentStatus,
  updateExecutionJobStatus,
  updateLibraryItem,
  updateProfile,
  updateProject,
  type DatabaseResult,
} from "@genpilot/database";
import { createTestDatabase, type TestDatabase } from "../helpers/database";

const OWNER = "20000000-0000-4000-8000-000000000001";
const EDITOR = "20000000-0000-4000-8000-000000000002";

function expectOk<T>(result: DatabaseResult<T>): T {
  if (!result.ok) throw new Error(`Expected ok, got ${result.error.code}: ${result.error.message}`);
  return result.data;
}

function expectError<T>(result: DatabaseResult<T>, code: string): void {
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe(code);
}

async function addUser(db: TestDatabase, id: string, email: string): Promise<void> {
  await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [
    id,
    email,
    JSON.stringify({ display_name: email.split("@")[0] }),
  ]);
}

describe("persistence across every domain", () => {
  it("writes and reads each domain through the repositories", async () => {
    const db = await createTestDatabase();
    await addUser(db, OWNER, "owner@test.local");
    await addUser(db, EDITOR, "editor@test.local");

    await db.asUser(OWNER);

    const profile = expectOk(await getProfile(db.client, OWNER));
    expect(profile).toMatchObject({ id: OWNER, email: "owner@test.local", role: "member" });
    const renamedProfile = expectOk(
      await updateProfile(db.client, OWNER, { displayName: "Owner" }),
    );
    expect(renamedProfile.displayName).toBe("Owner");

    // Workspaces: the trigger makes the creator an owner.
    const workspace = expectOk(
      await createWorkspace(db.client, { name: "Demo", slug: "demo", createdBy: OWNER }),
    );
    const members = expectOk(await listWorkspaceMembers(db.client, workspace.id));
    expect(members).toHaveLength(1);
    expect(members[0]).toMatchObject({ workspaceId: workspace.id, userId: OWNER, role: "owner" });
    expectOk(
      await addWorkspaceMember(db.client, {
        workspaceId: workspace.id,
        userId: EDITOR,
        role: "editor",
      }),
    );
    expect(expectOk(await listWorkspaceMembers(db.client, workspace.id))).toHaveLength(2);

    // Projects.
    const project = expectOk(
      await createProject(db.client, {
        workspaceId: workspace.id,
        name: "Demo project",
        slug: "demo-project",
        description: "First",
        createdBy: OWNER,
      }),
    );
    expect(expectOk(await getProject(db.client, project.id))?.description).toBe("First");
    expect(
      expectOk(await updateProject(db.client, project.id, { description: "Second" })).description,
    ).toBe("Second");
    expect(expectOk(await listProjects(db.client, workspace.id))).toHaveLength(1);
    expectError(
      await createProject(db.client, {
        workspaceId: workspace.id,
        name: "Duplicate",
        slug: "demo-project",
        createdBy: OWNER,
      }),
      "conflict",
    );
    expectError(
      await createProject(db.client, {
        workspaceId: workspace.id,
        name: "Bad slug",
        slug: "Bad Slug",
        createdBy: OWNER,
      }),
      "invalid",
    );

    // Applications.
    const application = expectOk(
      await createApplication(db.client, {
        projectId: project.id,
        name: "Demo app",
        slug: "demo-app",
        createdBy: OWNER,
      }),
    );
    const building = expectOk(
      await updateApplication(db.client, application.id, { status: "building" }),
    );
    expect(building.status).toBe("building");
    expect(expectOk(await listApplications(db.client, project.id))).toHaveLength(1);

    // Configurations: an upsert replaces the value of the same key.
    expectOk(
      await setConfiguration(db.client, {
        applicationId: application.id,
        environment: "development",
        key: "APP_TITLE",
        value: { text: "First" },
        createdBy: OWNER,
      }),
    );
    expectOk(
      await setConfiguration(db.client, {
        applicationId: application.id,
        environment: "development",
        key: "APP_TITLE",
        value: { text: "Second" },
        createdBy: OWNER,
      }),
    );
    const extra = expectOk(
      await setConfiguration(db.client, {
        applicationId: application.id,
        environment: "production",
        key: "APP_URL",
        value: { text: "https://demo.example.test" },
        createdBy: OWNER,
      }),
    );
    const configs = expectOk(await listConfigurations(db.client, application.id, "development"));
    expect(configs).toHaveLength(1);
    expect(configs[0]?.value).toEqual({ text: "Second" });
    expect(expectOk(await deleteConfiguration(db.client, extra.id))).toBe(true);
    expect(expectOk(await listConfigurations(db.client, application.id))).toHaveLength(1);

    // Library.
    const item = expectOk(
      await createLibraryItem(db.client, {
        workspaceId: workspace.id,
        kind: "template",
        name: "Landing",
        slug: "landing",
        content: { sections: ["hero"] },
        createdBy: OWNER,
      }),
    );
    const published = expectOk(
      await updateLibraryItem(db.client, item.id, {
        status: "published",
        content: { sections: ["hero", "cta"] },
      }),
    );
    expect(published).toMatchObject({
      status: "published",
      content: { sections: ["hero", "cta"] },
    });
    expect(
      expectOk(await listLibraryItems(db.client, workspace.id, { kind: "template" })),
    ).toHaveLength(1);

    // Conversations and messages.
    const conversation = expectOk(
      await createConversation(db.client, {
        workspaceId: workspace.id,
        projectId: project.id,
        applicationId: application.id,
        title: "Build it",
        createdBy: OWNER,
      }),
    );
    expect(
      expectOk(await renameConversation(db.client, conversation.id, "Build the app")).title,
    ).toBe("Build the app");
    expectOk(
      await appendMessage(db.client, {
        conversationId: conversation.id,
        role: "user",
        content: "Build a landing page",
        createdBy: OWNER,
      }),
    );
    expectOk(
      await appendMessage(db.client, {
        conversationId: conversation.id,
        role: "assistant",
        content: "Working on it",
        metadata: { model: "none" },
      }),
    );
    const messages = expectOk(await listMessages(db.client, conversation.id));
    expect(messages.map((message) => message.role)).toEqual(["user", "assistant"]);
    expect(messages[1]?.createdBy).toBeNull();

    // Build requests.
    const request = expectOk(
      await createBuildRequest(db.client, {
        projectId: project.id,
        applicationId: application.id,
        conversationId: conversation.id,
        prompt: "Build a landing page",
        requestedBy: OWNER,
      }),
    );
    expect(request.status).toBe("queued");
    expect(
      expectOk(await updateBuildRequestStatus(db.client, request.id, "succeeded")).status,
    ).toBe("succeeded");
    expect(expectOk(await listBuildRequests(db.client, application.id))).toHaveLength(1);

    // Artifacts.
    const storagePath = artifactStoragePath(workspace.id, application.id, "index.html");
    const artifact = expectOk(
      await createArtifact(db.client, {
        applicationId: application.id,
        buildRequestId: request.id,
        kind: "file",
        name: "index.html",
        storagePath,
        mimeType: "text/html",
        sizeBytes: 1024,
        createdBy: OWNER,
      }),
    );
    expect(artifact).toMatchObject({ storagePath, sizeBytes: 1024, mimeType: "text/html" });
    expect(expectOk(await listArtifacts(db.client, application.id))).toHaveLength(1);

    // Execution jobs.
    const job = expectOk(
      await createExecutionJob(db.client, {
        applicationId: application.id,
        buildRequestId: request.id,
        kind: "build",
        createdBy: OWNER,
      }),
    );
    expect(job).toMatchObject({ status: "queued", attempts: 0, maxAttempts: 3 });
    const running = expectOk(await updateExecutionJobStatus(db.client, job.id, "running"));
    expect(running.startedAt).not.toBeNull();
    expect(running.finishedAt).toBeNull();
    const done = expectOk(await updateExecutionJobStatus(db.client, job.id, "succeeded"));
    expect(done.finishedAt).not.toBeNull();
    expect(expectOk(await getExecutionJob(db.client, job.id))?.status).toBe("succeeded");
    expect(expectOk(await listExecutionJobs(db.client, application.id))).toHaveLength(1);

    // Deployments: one live version per environment.
    const deployment = expectOk(
      await createDeployment(db.client, {
        applicationId: application.id,
        artifactId: artifact.id,
        environment: "preview",
        version: "0.1.0",
        deployedBy: OWNER,
      }),
    );
    const live = expectOk(
      await updateDeploymentStatus(db.client, deployment.id, "live", {
        url: "https://demo.preview.example.test",
      }),
    );
    expect(live).toMatchObject({ status: "live", url: "https://demo.preview.example.test" });
    expect(live.finishedAt).not.toBeNull();
    expect(expectOk(await getDeployment(db.client, deployment.id))?.status).toBe("live");

    const second = expectOk(
      await createDeployment(db.client, {
        applicationId: application.id,
        environment: "preview",
        version: "0.2.0",
        deployedBy: OWNER,
      }),
    );
    expectError(await updateDeploymentStatus(db.client, second.id, "live"), "conflict");
    expect(expectOk(await listDeployments(db.client, application.id))).toHaveLength(2);
    expect(
      expectOk(await updateDeploymentStatus(db.client, deployment.id, "rolled_back")).status,
    ).toBe("rolled_back");
    expect(expectOk(await updateDeploymentStatus(db.client, second.id, "live")).status).toBe(
      "live",
    );

    // Audit.
    const event = expectOk(
      await recordAuditEvent(db.client, {
        workspaceId: workspace.id,
        actorId: OWNER,
        action: "project.created",
        entityType: "project",
        entityId: project.id,
        metadata: { slug: project.slug },
      }),
    );
    expect(event).toMatchObject({ action: "project.created", entityType: "project" });
    expect(
      expectOk(await listAuditEvents(db.client, workspace.id)).map((entry) => entry.id),
    ).toContain(event.id);

    // The editor sees the same workspace and its data.
    await db.asUser(EDITOR);
    expect(expectOk(await listProjects(db.client, workspace.id))).toHaveLength(1);

    await db.close();
  });

  it("cascades a workspace delete through every dependent domain", async () => {
    const db = await createTestDatabase();
    await addUser(db, OWNER, "owner@test.local");
    await db.asUser(OWNER);

    const workspace = expectOk(
      await createWorkspace(db.client, { name: "Cascade", slug: "cascade", createdBy: OWNER }),
    );
    const project = expectOk(
      await createProject(db.client, {
        workspaceId: workspace.id,
        name: "Cascade project",
        slug: "cascade-project",
        createdBy: OWNER,
      }),
    );
    const application = expectOk(
      await createApplication(db.client, {
        projectId: project.id,
        name: "Cascade app",
        slug: "cascade-app",
        createdBy: OWNER,
      }),
    );
    const conversation = expectOk(
      await createConversation(db.client, {
        workspaceId: workspace.id,
        projectId: project.id,
        applicationId: application.id,
        createdBy: OWNER,
      }),
    );
    expectOk(
      await appendMessage(db.client, {
        conversationId: conversation.id,
        role: "user",
        content: "Hello",
        createdBy: OWNER,
      }),
    );
    const request = expectOk(
      await createBuildRequest(db.client, {
        projectId: project.id,
        applicationId: application.id,
        conversationId: conversation.id,
        prompt: "Build",
        requestedBy: OWNER,
      }),
    );
    expectOk(
      await createArtifact(db.client, {
        applicationId: application.id,
        buildRequestId: request.id,
        kind: "log",
        name: "build.log",
        storagePath: artifactStoragePath(workspace.id, application.id, "build.log"),
        createdBy: OWNER,
      }),
    );
    expectOk(
      await createExecutionJob(db.client, {
        applicationId: application.id,
        buildRequestId: request.id,
        kind: "build",
        createdBy: OWNER,
      }),
    );
    expectOk(
      await createDeployment(db.client, {
        applicationId: application.id,
        environment: "production",
        version: "1.0.0",
        deployedBy: OWNER,
      }),
    );
    expectOk(
      await recordAuditEvent(db.client, {
        workspaceId: workspace.id,
        actorId: OWNER,
        action: "workspace.created",
        entityType: "workspace",
        entityId: workspace.id,
      }),
    );

    expect(expectOk(await deleteWorkspace(db.client, workspace.id))).toBe(true);

    await db.asService();
    for (const table of [
      "workspace_members",
      "projects",
      "applications",
      "configurations",
      "library_items",
      "conversations",
      "messages",
      "build_requests",
      "artifacts",
      "execution_jobs",
      "deployments",
    ]) {
      const rows = await db.query<{ count: string }>(
        `select count(*)::text as count from public.${table}`,
      );
      expect(Number(rows[0]?.count ?? -1), table).toBe(0);
    }

    const audit = await db.query<{ workspace_id: string | null }>(
      "select workspace_id from public.audit_events",
    );
    expect(audit).toHaveLength(1);
    expect(audit[0]?.workspace_id).toBeNull();

    await db.close();
  });
});
