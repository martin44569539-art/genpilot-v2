import Link from "next/link";
import { Badge, EmptyState, Panel } from "@genpilot/ui";
import type { LibraryItem, Project } from "@genpilot/database";

export type DashboardData = {
  userEmail: string;
  workspaceName: string;
  roleLabel: string;
  projects: readonly Project[];
  applicationsCount: number;
  libraryCount: number;
  libraryItems: readonly LibraryItem[];
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(date);
}

/** Home dashboard: workspace summary, recent projects and quick actions. */
export function DashboardView({ data }: { data: DashboardData }) {
  const activeCount = data.projects.filter((project) => project.status === "active").length;
  const archivedCount = data.projects.length - activeCount;
  const recentProjects = data.projects.slice(0, 5);
  const recentLibrary = data.libraryItems.slice(0, 5);

  return (
    <div className="page">
      <header className="page__header">
        <h2>Inicio</h2>
        <p>
          Espacio «{data.workspaceName}» · {data.userEmail} · {data.roleLabel}
        </p>
      </header>

      <section className="stat-grid" aria-label="Resumen del espacio">
        <div className="stat-card">
          <span className="stat-card__label">Proyectos</span>
          <strong className="stat-card__value">{data.projects.length}</strong>
          <span className="stat-card__meta">
            {activeCount} activos · {archivedCount} archivados
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Aplicaciones</span>
          <strong className="stat-card__value">{data.applicationsCount}</strong>
          <span className="stat-card__meta">En todos los proyectos</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Recursos</span>
          <strong className="stat-card__value">{data.libraryCount}</strong>
          <span className="stat-card__meta">En la biblioteca del espacio</span>
        </div>
      </section>

      <Panel title="Acciones" description="Atajos para empezar a trabajar.">
        <div className="quick-actions">
          <Link className="action-link" href="/proyectos#nuevo">
            Nuevo proyecto
          </Link>
          <Link className="action-link" href="/biblioteca#nuevo">
            Nuevo recurso
          </Link>
          <Link className="action-link" href="/espacio">
            Configurar espacio
          </Link>
        </div>
      </Panel>

      <Panel
        title="Proyectos recientes"
        description="Los últimos proyectos del espacio."
        actions={
          <Link className="data-link" href="/proyectos">
            Ver todos
          </Link>
        }
      >
        {recentProjects.length === 0 ? (
          <EmptyState
            title="Todavía no hay proyectos"
            description="Crea tu primer proyecto para empezar a organizar el trabajo."
            action={
              <Link className="action-link" href="/proyectos#nuevo">
                Crear proyecto
              </Link>
            }
          />
        ) : (
          <ul className="workspace-list">
            {recentProjects.map((project) => (
              <li key={project.id} className="workspace-list__item">
                <div className="workspace-list__main">
                  <Link
                    className="data-link workspace-list__title"
                    href={`/proyectos/${project.id}`}
                  >
                    {project.name}
                  </Link>
                  <span className="data-meta">
                    {project.slug} · actualizado {formatDate(project.updatedAt)}
                  </span>
                </div>
                <Badge tone={project.status === "active" ? "accent" : "neutral"}>
                  {project.status === "active" ? "Activo" : "Archivado"}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title="Biblioteca reciente"
        description="Recursos guardados en el espacio."
        actions={
          <Link className="data-link" href="/biblioteca">
            Ver biblioteca
          </Link>
        }
      >
        {recentLibrary.length === 0 ? (
          <p className="data-empty">Todavía no hay recursos en la biblioteca.</p>
        ) : (
          <ul className="workspace-list">
            {recentLibrary.map((item) => (
              <li key={item.id} className="workspace-list__item">
                <div className="workspace-list__main">
                  <Link className="data-link workspace-list__title" href={`/biblioteca/${item.id}`}>
                    {item.name}
                  </Link>
                  <span className="data-meta">
                    {item.kind} · {item.slug}
                  </span>
                </div>
                <Badge tone={item.status === "published" ? "accent" : "neutral"}>
                  {item.status === "published"
                    ? "Publicado"
                    : item.status === "archived"
                      ? "Archivado"
                      : "Borrador"}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
