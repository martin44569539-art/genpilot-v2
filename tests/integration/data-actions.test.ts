import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createProject as createProjectRow,
  createWorkspace,
  type DatabaseClient,
} from "@genpilot/database";
import type { SessionUser } from "@genpilot/security";
import { createTestDatabase, type TestDatabase } from "../helpers/database";
import { revalidatePath } from "../helpers/next-cache";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  createRequestDatabase: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getSessionUser: mocks.getSessionUser }));
vi.mock("@/lib/supabase/database", () => ({
  createRequestDatabase: mocks.createRequestDatabase,
}));

import {
  createApplicationAction,
  createConversationAction,
  createProjectAction,
  uploadFileAction,
} from "@/features/data/actions";

const OWNER = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const IDLE = { status: "idle" } as const;
const OWNER_SESSION: SessionUser = {
  id: OWNER,
  email: "owner@test.local",
  role: "owner",
};

type StorageError = { message?: string; statusCode?: string | number };
type UploadRecord = {
  bucket: string;
  path: string;
  bytes: ArrayBuffer;
  contentType: string;
  upsert: boolean;
};

type FakeStorage = {
  client: DatabaseClient | object;
  uploads: UploadRecord[];
  uploadError: StorageError | null;
};

function createFakeStorage(): FakeStorage {
  const state: FakeStorage = {
    client: {},
    uploads: [],
    uploadError: null,
  };

  state.client = {
    storage: {
      from(bucket: string) {
        return {
          async upload(
            path: string,
            bytes: ArrayBuffer,
            options: { contentType: string; upsert: boolean },
          ) {
            if (state.uploadError) return { data: null, error: state.uploadError };
            state.uploads.push({
              bucket,
              path,
              bytes,
              contentType: options.contentType,
              upsert: options.upsert,
            });
            return { data: { path }, error: null };
          },
        };
      },
    },
  };

  return state;
}

function fields(values: Record<string, string>): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries(values)) form.append(name, value);
  return form;
}

function fileForm(workspaceId: string, file: File): FormData {
  const form = fields({ workspaceId });
  form.append("file", file);
  return form;
}

async function addUser(db: TestDatabase, id: string, email: string): Promise<void> {
  await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [
    id,
    email,
    JSON.stringify({ display_name: email.split("@")[0] }),
  ]);
}

let db: TestDatabase;
let workspaceId = "";
let projectId = "";
let storage: FakeStorage;

beforeEach(async () => {
  db = await createTestDatabase();
  await addUser(db, OWNER, "owner@test.local");
  await db.asUser(OWNER);

  const workspace = await createWorkspace(db.client, {
    name: "Test Workspace",
    slug: "test-workspace",
    createdBy: OWNER,
  });
  if (!workspace.ok) throw new Error(`Workspace setup failed: ${workspace.error.code}`);
  workspaceId = workspace.data.id;

  const project = await createProjectRow(db.client, {
    workspaceId,
    name: "Existing project",
    slug: "existing-project",
    createdBy: OWNER,
  });
  if (!project.ok) throw new Error(`Project setup failed: ${project.error.code}`);
  projectId = project.data.id;

  storage = createFakeStorage();
  mocks.getSessionUser.mockReset();
  mocks.getSessionUser.mockResolvedValue(OWNER_SESSION);
  mocks.createRequestDatabase.mockReset();
  mocks.createRequestDatabase.mockResolvedValue({ db: db.client, supabase: storage.client });
  revalidatePath.mockReset();
});

afterEach(async () => {
  await db.close();
});

describe("server actions for /datos", () => {
  it("rejects writes without a session or with a read-only role", async () => {
    mocks.getSessionUser.mockResolvedValueOnce(null);
    const anonymous = await createProjectAction(
      IDLE,
      fields({ workspaceId, name: "Sin sesión", slug: "sin-sesion" }),
    );
    expect(anonymous).toEqual({ status: "error", message: "Necesitas iniciar sesión." });
    expect(mocks.createRequestDatabase).not.toHaveBeenCalled();

    mocks.getSessionUser.mockResolvedValueOnce({ ...OWNER_SESSION, role: "viewer" });
    const viewer = await uploadFileAction(
      IDLE,
      fileForm(workspaceId, new File(["hola"], "nota.txt", { type: "text/plain" })),
    );
    expect(viewer).toEqual({ status: "error", message: "Tu cuenta no puede cambiar datos." });
    expect(mocks.createRequestDatabase).not.toHaveBeenCalled();
    expect(storage.uploads).toHaveLength(0);
  });

  it("creates a project, rejects invalid input and maps a duplicate slug", async () => {
    const created = await createProjectAction(
      IDLE,
      fields({ workspaceId, name: "Landing del estudio", slug: "" }),
    );
    expect(created).toEqual({
      status: "success",
      message: "Proyecto «Landing del estudio» creado.",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/datos");

    const rows = await db.query<{ slug: string; created_by: string; workspace_id: string }>(
      "select slug, created_by, workspace_id from public.projects where slug = $1",
      ["landing-del-estudio"],
    );
    expect(rows).toEqual([
      { slug: "landing-del-estudio", created_by: OWNER, workspace_id: workspaceId },
    ]);

    const invalid = await createProjectAction(
      IDLE,
      fields({ workspaceId, name: "x", slug: "Bad Slug" }),
    );
    expect(invalid.status).toBe("error");
    expect(invalid.issues?.map((issue) => issue.field)).toEqual(
      expect.arrayContaining(["name", "slug"]),
    );

    const duplicate = await createProjectAction(
      IDLE,
      fields({ workspaceId, name: "Otro proyecto", slug: "existing-project" }),
    );
    expect(duplicate).toEqual({
      status: "error",
      message: "Ya existe un registro con ese identificador.",
    });
  });

  it("creates an application inside an accessible project", async () => {
    const created = await createApplicationAction(
      IDLE,
      fields({ projectId, name: "Web pública", slug: "" }),
    );
    expect(created).toEqual({
      status: "success",
      message: "Aplicación «Web pública» creada.",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/datos");

    const rows = await db.query<{
      slug: string;
      framework: string;
      created_by: string;
      project_id: string;
    }>(
      "select slug, framework, created_by, project_id from public.applications where project_id = $1",
      [projectId],
    );
    expect(rows).toEqual([
      {
        slug: "web-publica",
        framework: "next",
        created_by: OWNER,
        project_id: projectId,
      },
    ]);

    const missingProject = await createApplicationAction(
      IDLE,
      fields({
        projectId: "00000000-0000-4000-8000-000000000000",
        name: "Otra app",
        slug: "otra-app",
      }),
    );
    expect(missingProject).toEqual({
      status: "error",
      message: "El proyecto no existe o no tienes acceso.",
    });
  });

  it("creates conversations in a workspace and checks the project belongs to it", async () => {
    const withoutProject = await createConversationAction(
      IDLE,
      fields({ workspaceId, title: "Ideas para la landing", projectId: "" }),
    );
    expect(withoutProject).toEqual({
      status: "success",
      message: "Conversación «Ideas para la landing» creada.",
    });

    const withProject = await createConversationAction(
      IDLE,
      fields({ workspaceId, title: "Plan del proyecto", projectId }),
    );
    expect(withProject).toEqual({
      status: "success",
      message: "Conversación «Plan del proyecto» creada.",
    });

    const rows = await db.query<{
      title: string;
      project_id: string | null;
      created_by: string;
    }>(
      "select title, project_id, created_by from public.conversations where workspace_id = $1 order by title",
      [workspaceId],
    );
    expect(rows).toEqual([
      { title: "Ideas para la landing", project_id: null, created_by: OWNER },
      { title: "Plan del proyecto", project_id: projectId, created_by: OWNER },
    ]);

    const otherWorkspace = await createWorkspace(db.client, {
      name: "Other Workspace",
      slug: "other-workspace",
      createdBy: OWNER,
    });
    if (!otherWorkspace.ok) throw new Error(otherWorkspace.error.code);
    const otherProject = await createProjectRow(db.client, {
      workspaceId: otherWorkspace.data.id,
      name: "Other project",
      slug: "other-project",
      createdBy: OWNER,
    });
    if (!otherProject.ok) throw new Error(otherProject.error.code);

    const mismatch = await createConversationAction(
      IDLE,
      fields({ workspaceId, title: "Cruzada", projectId: otherProject.data.id }),
    );
    expect(mismatch).toEqual({
      status: "error",
      message: "El proyecto no pertenece a este espacio.",
    });
  });

  it("uploads a library file, validates it before storage and maps a storage conflict", async () => {
    const file = new File(["hola mundo"], "nota.txt", { type: "text/plain" });
    const uploaded = await uploadFileAction(IDLE, fileForm(workspaceId, file));
    expect(uploaded).toEqual({
      status: "success",
      message: "Archivo «nota.txt» subido.",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/datos");
    expect(revalidatePath).toHaveBeenCalledWith("/biblioteca");

    const upload = storage.uploads[0];
    expect(upload).toMatchObject({
      bucket: "library",
      path: `${workspaceId}/library/uploads/nota.txt`,
      contentType: "text/plain",
      upsert: false,
    });
    expect(upload ? new TextDecoder().decode(upload.bytes) : "").toBe("hola mundo");

    const invalid = await uploadFileAction(
      IDLE,
      fileForm(workspaceId, new File(["x"], "tool.exe", { type: "application/x-msdownload" })),
    );
    expect(invalid.status).toBe("error");
    expect(invalid.issues?.map((issue) => issue.field)).toContain("file");
    expect(storage.uploads).toHaveLength(1);

    storage.uploadError = { statusCode: "409", message: "Object already exists" };
    const conflict = await uploadFileAction(
      IDLE,
      fileForm(workspaceId, new File(["otra vez"], "nota.txt", { type: "text/plain" })),
    );
    expect(conflict).toEqual({
      status: "error",
      message: "Ya existe un registro con ese identificador.",
    });
  });
});
