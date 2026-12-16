import type { Metadata } from "next";
import Link from "next/link";
import { authorize } from "@genpilot/security";
import {
  libraryStoragePath,
  listApplications,
  listConversations,
  listProjects,
  listWorkspaces,
} from "@genpilot/database";
import { EmptyState, Panel } from "@genpilot/ui";
import { requireSessionUser } from "@/lib/auth";
import { createRequestDatabase } from "@/lib/supabase/database";
import type { ServerSupabaseClient } from "@/lib/supabase/server";
import { createLibraryDownloadUrl, listLibraryFiles } from "@/lib/supabase/storage-gateway";
import {
  CreateApplicationForm,
  CreateConversationForm,
  CreateProjectForm,
  UploadFileForm,
} from "@/features/data/data-forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Datos" };

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Lists the workspace's stored library files with a short-lived download URL. */
async function readLibraryFiles(
  supabase: ServerSupabaseClient,
  workspaceId: string,
): Promise<{ name: string; size: number; url: string | null }[]> {
  const files = await listLibraryFiles(supabase, workspaceId);
  if (!files.ok) return [];

  return Promise.all(
    files.data.map(async (file) => {
      let path: string | null = null;
      try {
        path = libraryStoragePath(workspaceId, "uploads", file.name);
      } catch {
        path = null;
      }
      const link = path ? await createLibraryDownloadUrl(supabase, path) : null;
      return { name: file.name, size: file.size, url: link && link.ok ? link.data.url : null };
    }),
  );
}

type DataPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Real data screen: it reads and writes through the repositories and storage
 * with the signed-in user's session, so row-level policies apply.
 */
export default async function DataPage({ searchParams }: DataPageProps) {
  const user = await requireSessionUser();

  if (!authorize(user, "chat:read").allowed) {
    return (
      <div className="page">
        <EmptyState
          title="Sin permiso"
          description="Tu cuenta no puede ver los datos de este espacio."
        />
      </div>
    );
  }

  const request = await createRequestDatabase();
  if (!request) {
    return (
      <div className="page">
        <EmptyState
          title="Supabase no está configurado"
          description="Define NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local."
        />
      </div>
    );
  }

  const { db, supabase } = request;
  const params = await searchParams;
  const requestedWorkspace = typeof params.ws === "string" ? params.ws : "";

  const workspacesResult = await listWorkspaces(db);
  if (!workspacesResult.ok) {
    return (
      <div className="page">
        <EmptyState
          title="No se pudieron leer los espacios"
          description="La base de datos respondió con un error. Intenta de nuevo en un momento."
        />
      </div>
    );
  }

  const workspaces = workspacesResult.data;
  const selected =
    workspaces.find((workspace) => workspace.id === requestedWorkspace) ?? workspaces[0];

  if (!selected) {
    return (
      <div className="page">
        <header className="page__header">
          <h2>Datos reales</h2>
          <p>Cada lectura y escritura usa tu sesión y las políticas RLS de Supabase.</p>
        </header>
        <EmptyState
          title="Sin espacios"
          description="Tu cuenta todavía no pertenece a ningún espacio de trabajo."
        />
      </div>
    );
  }

  const [projectsResult, conversationsResult, files] = await Promise.all([
    listProjects(db, selected.id),
    listConversations(db, selected.id),
    readLibraryFiles(supabase, selected.id),
  ]);

  const projects = projectsResult.ok ? projectsResult.data : [];
  const conversations = conversationsResult.ok ? conversationsResult.data : [];
  const projectNames = new Map(projects.map((project) => [project.id, project.name]));
  const projectOptions = projects.map((project) => ({ id: project.id, label: project.name }));

  const applicationResults = await Promise.all(
    projects.map(async (project) => ({ project, result: await listApplications(db, project.id) })),
  );
  const applications = applicationResults.flatMap(({ project, result }) =>
    result.ok ? result.data.map((application) => ({ application, projectName: project.name })) : [],
  );

  const readErrors = [
    projectsResult.ok ? null : "proyectos",
    conversationsResult.ok ? null : "conversaciones",
  ].filter((name): name is string => name !== null);

  return (
    <div className="page">
      <header className="page__header">
        <h2>Datos reales</h2>
        <p>Cada lectura y escritura usa tu sesión y las políticas RLS de Supabase.</p>
      </header>

      {readErrors.length > 0 ? (
        <p className="data-alert data-alert--error" role="alert">
          No se pudieron leer: {readErrors.join(", ")}.
        </p>
      ) : null}

      <Panel title="Espacio" description="Solo ves los espacios a los que pertenece tu cuenta.">
        <ul className="data-list">
          {workspaces.map((workspace) => (
            <li key={workspace.id} className="data-item">
              {workspace.id === selected.id ? (
                <strong>{workspace.name}</strong>
              ) : (
                <Link className="data-link" href={`/datos?ws=${workspace.id}`}>
                  {workspace.name}
                </Link>
              )}
              <span className="data-meta">
                {workspace.slug} · {workspace.id}
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Proyectos" description="Leídos con listProjects y tu sesión.">
        {projects.length === 0 ? (
          <p className="data-empty">Todavía no hay proyectos en este espacio.</p>
        ) : (
          <ul className="data-list">
            {projects.map((project) => (
              <li key={project.id} className="data-item">
                <span>{project.name}</span>
                <span className="data-meta">
                  {project.slug} · {project.status} · {formatDate(project.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <h3 className="data-subtitle">Nuevo proyecto</h3>
        <CreateProjectForm workspaceId={selected.id} />
      </Panel>

      <Panel title="Aplicaciones" description="Leídas con listApplications por proyecto.">
        {applications.length === 0 ? (
          <p className="data-empty">Todavía no hay aplicaciones en este espacio.</p>
        ) : (
          <ul className="data-list">
            {applications.map(({ application, projectName }) => (
              <li key={application.id} className="data-item">
                <span>{application.name}</span>
                <span className="data-meta">
                  {projectName} · {application.slug} · {application.framework} ·{" "}
                  {application.status}
                </span>
              </li>
            ))}
          </ul>
        )}
        <h3 className="data-subtitle">Nueva aplicación</h3>
        <CreateApplicationForm projects={projectOptions} />
      </Panel>

      <Panel title="Conversaciones" description="Leídas con listConversations y tu sesión.">
        {conversations.length === 0 ? (
          <p className="data-empty">Todavía no hay conversaciones en este espacio.</p>
        ) : (
          <ul className="data-list">
            {conversations.map((conversation) => (
              <li key={conversation.id} className="data-item">
                <span>{conversation.title}</span>
                <span className="data-meta">
                  {conversation.projectId
                    ? (projectNames.get(conversation.projectId) ?? conversation.projectId)
                    : "Sin proyecto"}{" "}
                  · {formatDate(conversation.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <h3 className="data-subtitle">Nueva conversación</h3>
        <CreateConversationForm workspaceId={selected.id} projects={projectOptions} />
      </Panel>

      <Panel
        title="Archivos"
        description="Bucket privado library, carpeta del espacio y URLs firmadas de 60 segundos."
      >
        {files.length === 0 ? (
          <p className="data-empty">Todavía no hay archivos en este espacio.</p>
        ) : (
          <ul className="data-list">
            {files.map((file) => (
              <li key={file.name} className="data-item">
                {file.url ? (
                  <a className="data-link" href={file.url} target="_blank" rel="noreferrer">
                    {file.name}
                  </a>
                ) : (
                  <span>{file.name}</span>
                )}
                <span className="data-meta">{formatSize(file.size)}</span>
              </li>
            ))}
          </ul>
        )}
        <h3 className="data-subtitle">Subir archivo</h3>
        <UploadFileForm workspaceId={selected.id} />
      </Panel>
    </div>
  );
}
