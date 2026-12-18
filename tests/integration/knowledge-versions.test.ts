import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createAgent,
  createApplication,
  createApplicationVersion,
  createArtifact,
  createArtifactVersion,
  createKnowledgeChunk,
  createKnowledgeSource,
  createProject,
  createWorkspace,
  deleteKnowledgeSource,
  getApplicationVersion,
  listApplicationVersions,
  listKnowledgeChunksBySource,
  listKnowledgeSources,
  updateKnowledgeSource,
} from "@genpilot/database";
import { createTestDatabase, type TestDatabase } from "../helpers/database";

const OWNER = "22222222-2222-4222-8222-222222222222";
const OTHER = "33333333-3333-4333-8333-333333333333";

let db: TestDatabase;
let applicationId = "";
let agentId = "";
let workspaceId = "";
let projectId = "";

async function addUser(id: string, email: string): Promise<void> {
  await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [
    id,
    email,
    JSON.stringify({ display_name: email.split("@")[0] }),
  ]);
}

beforeAll(async () => {
  db = await createTestDatabase();
  await addUser(OWNER, "owner@kv.test");
  await addUser(OTHER, "other@kv.test");
  await db.asUser(OWNER);
  const workspace = await createWorkspace(db.client, {
    name: "KV workspace",
    slug: "kv-workspace",
    createdBy: OWNER,
  });
  if (!workspace.ok) throw new Error("workspace setup failed");
  workspaceId = workspace.data.id;
  const project = await createProject(db.client, {
    workspaceId,
    name: "KV project",
    slug: "kv-project",
    description: "test",
    createdBy: OWNER,
  });
  if (!project.ok) throw new Error("project setup failed");
  projectId = project.data.id;
  const application = await createApplication(db.client, {
    projectId,
    name: "KV app",
    slug: "kv-app",
    framework: "next",
    createdBy: OWNER,
  });
  if (!application.ok) throw new Error("application setup failed");
  applicationId = application.data.id;
  const agent = await createAgent(db.client, {
    applicationId,
    name: "KV agent",
    description: "agent",
    role: "assistant",
    instructions: "help",
    objective: "help",
    isPrimary: true,
    createdBy: OWNER,
  });
  if (!agent.ok) throw new Error("agent setup failed");
  agentId = agent.data.id;
});

afterAll(async () => {
  await db.close();
});

describe("phase 12 knowledge and versions", () => {
  it("creates a knowledge source with chunks", async () => {
    await db.asUser(OWNER);
    const source = await createKnowledgeSource(db.client, {
      agentId,
      kind: "document",
      title: "FAQ",
      content: { text: "GenPilot is a builder." },
      status: "processed",
      createdBy: OWNER,
    });
    expect(source.ok).toBe(true);
    if (!source.ok) return;
    const chunk = await createKnowledgeChunk(db.client, {
      sourceId: source.data.id,
      chunkIndex: 0,
      content: "GenPilot is a builder.",
    });
    expect(chunk.ok).toBe(true);
    const chunks = await listKnowledgeChunksBySource(db.client, source.data.id);
    expect(chunks.ok).toBe(true);
    if (chunks.ok) expect(chunks.data).toHaveLength(1);
  });

  it("updates knowledge source status", async () => {
    await db.asUser(OWNER);
    const sources = await listKnowledgeSources(db.client, agentId);
    expect(sources.ok).toBe(true);
    if (!sources.ok || sources.data.length === 0) return;
    const updated = await updateKnowledgeSource(db.client, sources.data[0]!.id, {
      status: "failed",
      errorMessage: "boom",
    });
    expect(updated.ok).toBe(true);
    if (updated.ok) expect(updated.data.status).toBe("failed");
  });

  it("deletes a knowledge source and its chunks", async () => {
    await db.asUser(OWNER);
    const source = await createKnowledgeSource(db.client, {
      agentId,
      kind: "faq",
      title: "Temp",
      content: {},
      createdBy: OWNER,
    });
    if (!source.ok) return;
    await createKnowledgeChunk(db.client, {
      sourceId: source.data.id,
      chunkIndex: 0,
      content: "temp",
    });
    const deleted = await deleteKnowledgeSource(db.client, source.data.id);
    expect(deleted.ok).toBe(true);
    const chunks = await listKnowledgeChunksBySource(db.client, source.data.id);
    expect(chunks.ok).toBe(true);
    if (chunks.ok) expect(chunks.data).toHaveLength(0);
  });

  it("creates and lists application versions", async () => {
    await db.asUser(OWNER);
    const version = await createApplicationVersion(db.client, {
      applicationId,
      versionNumber: 1,
      label: "v1",
      changeNote: "initial",
      snapshot: { files: [] },
      createdBy: OWNER,
    });
    expect(version.ok).toBe(true);
    const versions = await listApplicationVersions(db.client, applicationId);
    expect(versions.ok).toBe(true);
    if (versions.ok) expect(versions.data.length).toBeGreaterThanOrEqual(1);
    if (version.ok) {
      const fetched = await getApplicationVersion(db.client, version.data.id);
      expect(fetched.ok).toBe(true);
    }
  });

  it("creates an artifact version", async () => {
    await db.asUser(OWNER);
    const artifact = await createArtifact(db.client, {
      applicationId,
      kind: "file",
      name: "page.tsx",
      storagePath: `generated/${applicationId}/page.tsx`,
      createdBy: OWNER,
    });
    expect(artifact.ok).toBe(true);
    if (!artifact.ok) return;
    const version = await createArtifactVersion(db.client, {
      artifactId: artifact.data.id,
      versionNumber: 1,
      storagePath: artifact.data.storagePath,
      sizeBytes: 10,
      createdBy: OWNER,
    });
    expect(version.ok).toBe(true);
  });

  it("isolates knowledge between users (RLS)", async () => {
    await db.asUser(OTHER);
    const sources = await listKnowledgeSources(db.client, agentId);
    expect(sources.ok).toBe(true);
    if (sources.ok) expect(sources.data).toHaveLength(0);
  });
});
