import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, EmptyState, Panel } from "@genpilot/ui";
import { isUuid } from "@genpilot/shared";
import {
  getProjectDetails,
  listProjectApplications,
  listWorkspaceProjects,
} from "@genpilot/project-manager";
import {
  CreateApplicationForm,
  DeleteApplicationForm,
  DeleteProjectForm,
  EditApplicationForm,
  EditProjectForm,
} from "@/features/projects/forms";
import {
  applicationStatusLabel,
  formatDateTime,
  frameworkLabel,
  projectStatusLabel,
} from "@/features/projects/project-labels";
import { AccessNotice } from "@/features/workspace/access-notice";
import { loadWorkspaceAccess } from "@/lib/workspace";

type ProjectPageProps = {
  params: Promise<{ projectId: string }>;
};

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { projectId } = await params;
  const access = await loadWorkspaceAccess();
  if (!access.ok || !isUuid(projectId)) return { title: "Proyecto" };
  const project = await getProjectDetails(access.data.db, projectId);
  return { title: project.ok ? project.data.name : "Proyecto" };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { projectId } = await params;
  const access = await loadWorkspaceAccess();
  if (!access.ok) return <AccessNotice access={access} />;

  if (!isUuid(projectId)) notFound();

  const [projectResult, applicationsResult, projectsResult] = await Promise.all([
    getProjectDetails(access.data.db, projectId),
    listProjectApplications(access.data.db, projectId),
    listWorkspaceProjects(access.data.db, access.data.workspace.id),
  ]);

  if (!projectResult.ok) {
    return (
      <div className="page">
        <EmptyState
          title="No se pudo abrir el proyecto"
          description={projectResult.error.message}
        />
      </div>
    );
  }
  if (projectResult.data.workspaceId !== access.data.workspace.id) notFound();

  const project = projectResult.data;
  const applications = applicationsResult.ok ? applicationsResult.data : [];
  const siblings = projectsResult.ok ? projectsResult.data : [];
  const index = siblings.findIndex((item) => item.id === project.id);
  const previous = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : undefined;

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Migas de pan">
        <Link className="data-link" href="/proyectos">
          Proyectos
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{project.name}</span>
      </nav>

      <header className="page__header">
        <div className="page__title-row">
          <h2>{project.name}</h2>
          <Badge tone={project.status === "active" ? "accent" : "neutral"}>
            {projectStatusLabel(project.status)}
          </Badge>
        </div>
        <p>
          {project.slug} · creado {formatDateTime(project.createdAt)} · actualizado{" "}
          {formatDateTime(project.updatedAt)}
        </p>
        {project.description ? <p>{project.description}</p> : null}
      </header>

      <nav className="project-switcher" aria-label="Navegación entre proyectos">
        {previous ? (
          <Link className="data-link" href={`/proyectos/${previous.id}`}>
            ← {previous.name}
          </Link>
        ) : (
          <span className="data-meta">Es el primer proyecto</span>
        )}
        <Link className="data-link" href="/proyectos">
          Todos los proyectos
        </Link>
        {next ? (
          <Link className="data-link" href={`/proyectos/${next.id}`}>
            {next.name} →
          </Link>
        ) : (
          <span className="data-meta">Es el último proyecto</span>
        )}
      </nav>

      <Panel
        title="Aplicaciones"
        description="Cada proyecto puede tener varias aplicaciones (web, API, sitio estático)."
      >
        {applications.length === 0 ? (
          <p className="data-empty">Todavía no hay aplicaciones en este proyecto.</p>
        ) : (
          <ul className="project-card-list">
            {applications.map((application) => (
              <li key={application.id} className="project-card">
                <div className="workspace-list__item">
                  <div className="workspace-list__main">
                    <span className="workspace-list__title">{application.name}</span>
                    <span className="data-meta">
                      {application.slug} · {frameworkLabel(application.framework)} · actualizado{" "}
                      {formatDateTime(application.updatedAt)}
                    </span>
                  </div>
                  <Badge tone={application.status === "ready" ? "accent" : "neutral"}>
                    {applicationStatusLabel(application.status)}
                  </Badge>
                </div>
                <details className="project-details">
                  <summary>Editar aplicación</summary>
                  <EditApplicationForm application={application} projectId={project.id} />
                  <DeleteApplicationForm
                    applicationId={application.id}
                    applicationName={application.name}
                    projectId={project.id}
                  />
                </details>
              </li>
            ))}
          </ul>
        )}
        <h3 className="data-subtitle">Nueva aplicación</h3>
        <CreateApplicationForm projectId={project.id} />
      </Panel>

      <Panel
        title="Editar proyecto"
        description="Cambia el nombre, el identificador, la descripción o el estado."
      >
        <EditProjectForm project={project} />
      </Panel>

      <Panel
        title="Zona de riesgo"
        description="Las acciones de esta sección no se pueden deshacer."
      >
        <DeleteProjectForm projectId={project.id} projectName={project.name} />
      </Panel>
    </div>
  );
}
