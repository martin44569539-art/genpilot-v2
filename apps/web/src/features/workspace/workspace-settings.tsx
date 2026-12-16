import Link from "next/link";
import { Badge, Panel } from "@genpilot/ui";
import { WorkspaceSettingsForm } from "@/features/workspace/workspace-forms";
import type { WorkspaceAccess } from "@/lib/workspace";
import type { WorkspaceRole } from "@genpilot/database";

const ROLE_LABELS: Record<WorkspaceRole, string> = {
  owner: "Propietario",
  editor: "Editor",
  viewer: "Lector",
};

export function roleLabel(role: WorkspaceRole): string {
  return ROLE_LABELS[role];
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

/** Workspace settings: name, slug and member list. */
export function WorkspaceSettings({ access }: { access: WorkspaceAccess }) {
  const { workspace, members, role, user } = access;

  return (
    <div className="page">
      <header className="page__header">
        <h2>Espacio de trabajo</h2>
        <p>Cambia el nombre y el identificador. Los miembros se listan con su rol.</p>
      </header>

      <Panel
        title="Configuración"
        description="Estos datos se guardan en la base de datos y se mantienen al volver a iniciar sesión."
      >
        <WorkspaceSettingsForm workspace={workspace} canEdit={role === "owner"} />
      </Panel>

      <Panel
        title="Miembros"
        description="Quién pertenece a este espacio y qué puede hacer."
        actions={<Badge>{members.length} miembros</Badge>}
      >
        <ul className="workspace-list">
          {members.map((member) => (
            <li key={member.userId} className="workspace-list__item">
              <div className="workspace-list__main">
                <span className="workspace-list__title">
                  {member.userId === user.id ? `Tú (${user.email})` : member.userId}
                </span>
                <span className="data-meta">Miembro desde {formatDate(member.joinedAt)}</span>
              </div>
              <Badge tone={member.role === "owner" ? "accent" : "neutral"}>
                {roleLabel(member.role)}
              </Badge>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Detalles" description="Metadatos del espacio actual.">
        <dl className="account-meta">
          <div className="account-meta__row">
            <dt>Identificador</dt>
            <dd>{workspace.slug}</dd>
          </div>
          <div className="account-meta__row">
            <dt>Tu rol</dt>
            <dd>{role ? roleLabel(role) : "Sin rol"}</dd>
          </div>
          <div className="account-meta__row">
            <dt>Creado</dt>
            <dd>{formatDate(workspace.createdAt)}</dd>
          </div>
          <div className="account-meta__row">
            <dt>Proyectos</dt>
            <dd>
              <Link className="data-link" href="/proyectos">
                Ver proyectos del espacio
              </Link>
            </dd>
          </div>
        </dl>
      </Panel>
    </div>
  );
}
