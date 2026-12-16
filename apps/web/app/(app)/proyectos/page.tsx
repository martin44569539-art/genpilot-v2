import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState, Panel } from "@genpilot/ui";
import { listWorkspaceProjects } from "@genpilot/project-manager";
import { CreateProjectForm } from "@/features/projects/forms";
import {
  formatDateTime,
  isProjectStatusFilter,
  projectStatusLabel,
} from "@/features/projects/project-labels";
import { ProjectToolbar } from "@/features/projects/project-toolbar";
import { AccessNotice } from "@/features/workspace/access-notice";
import { loadWorkspaceAccess } from "@/lib/workspace";

export const metadata: Metadata = { title: "Proyectos" };

type ProjectsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const access = await loadWorkspaceAccess();
  if (!access.ok) return <AccessNotice access={access} />;

  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : "";
  const rawStatus = typeof params.status === "string" ? params.status : "";
  const status = isProjectStatusFilter(rawStatus) ? rawStatus : "";

  const projectsResult = await listWorkspaceProjects(access.data.db, access.data.workspace.id, {
    query,
    status,
  });
  if (!projectsResult.ok) {
    return (
      <div className="page">
        <EmptyState
          title="No se pudieron leer los proyectos"
          description={projectsResult.error.message}
        />
      </div>
    );
  }

  const projects = projectsResult.data;
  const filtering = query.trim().length > 0 || status.length > 0;

  return (
    <div className="page">
      <header className="page__header">
        <h2>Proyectos</h2>
        <p>Crea, edita, archiva y elimina los proyectos de «{access.data.workspace.name}».</p>
      </header>

      <Panel title="Buscar y filtrar" description="Encuentra un proyecto por texto o por estado.">
        <ProjectToolbar values={{ query, status }} />
      </Panel>

      <Panel
        title="Lista de proyectos"
        description={`${projects.length} ${projects.length === 1 ? "proyecto" : "proyectos"}${
          filtering ? " con los filtros actuales" : ""
        }.`}
      >
        {projects.length === 0 ? (
          <EmptyState
            title={filtering ? "Sin resultados" : "Todavía no hay proyectos"}
            description={
              filtering
                ? "Prueba con otro texto o cambia el filtro de estado."
                : "Crea tu primer proyecto en el formulario de abajo."
            }
            action={
              filtering ? (
                <Link className="action-link" href="/proyectos">
                  Limpiar filtros
                </Link>
              ) : undefined
            }
          />
        ) : (
          <ul className="workspace-list">
            {projects.map((project) => (
              <li key={project.id} className="workspace-list__item">
                <div className="workspace-list__main">
                  <Link
                    className="data-link workspace-list__title"
                    href={`/proyectos/${project.id}`}
                  >
                    {project.name}
                  </Link>
                  {project.description ? (
                    <p className="workspace-list__text">{project.description}</p>
                  ) : null}
                  <span className="data-meta">
                    {project.slug} · actualizado {formatDateTime(project.updatedAt)}
                  </span>
                </div>
                <Badge tone={project.status === "active" ? "accent" : "neutral"}>
                  {projectStatusLabel(project.status)}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title="Nuevo proyecto"
        description="El proyecto queda en el espacio actual y se guarda en la base de datos."
      >
        <CreateProjectForm />
      </Panel>
    </div>
  );
}
