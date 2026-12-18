import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createProject,
  createWorkspace,
  getApplication,
  listAgents,
  listAgentTools,
} from "@genpilot/database";
import { executeBuild } from "@genpilot/builder";
import { createTestDatabase, type TestDatabase } from "../helpers/database";

const OWNER = "11111111-1111-4111-8111-111111111111";

let db: TestDatabase;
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
  await addUser(OWNER, "owner@builder.test");
  await db.asUser(OWNER);
  const workspace = await createWorkspace(db.client, {
    name: "Builder workspace",
    slug: "builder-workspace",
    createdBy: OWNER,
  });
  if (!workspace.ok) throw new Error("workspace setup failed");
  workspaceId = workspace.data.id;
  const project = await createProject(db.client, {
    workspaceId,
    name: "Builder project",
    slug: "builder-project",
    description: "Proyecto de prueba",
    createdBy: OWNER,
  });
  if (!project.ok) throw new Error("project setup failed");
  projectId = project.data.id;
});

afterAll(async () => {
  await db.close();
});

describe("builder", () => {
  it("builds an application with a primary agent and tools", async () => {
    await db.asUser(OWNER);
    const result = await executeBuild(db.client, {
      projectId,
      prompt: "Creá una tienda online con asistente de ventas",
      requestedBy: OWNER,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.agent.role).toBe("sales");
    expect(result.data.agent.isPrimary).toBe(true);
    expect(result.data.tools.length).toBeGreaterThan(0);

    const app = await getApplication(db.client, result.data.application.id);
    expect(app.ok).toBe(true);
    if (app.ok) expect(app.data?.id).toBe(result.data.application.id);

    const agents = await listAgents(db.client, result.data.application.id);
    expect(agents.ok).toBe(true);
    if (agents.ok) {
      expect(agents.data).toHaveLength(1);
      expect(agents.data[0]?.isPrimary).toBe(true);
    }

    const tools = await listAgentTools(db.client, result.data.agent.id);
    expect(tools.ok).toBe(true);
    if (tools.ok) expect(tools.data.length).toBe(result.data.tools.length);

    expect(result.data.generatedFiles.length).toBeGreaterThan(0);
    expect(result.data.generatedFiles.some((file) => file.path === "app/page.tsx")).toBe(true);
    expect(result.data.generatedFiles.some((file) => file.kind === "component")).toBe(true);
  });
});
