import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, EmptyState, Panel } from "@genpilot/ui";
import { getLibraryItem } from "@genpilot/database";
import { isUuid } from "@genpilot/shared";
import { DeleteLibraryItemForm, EditLibraryItemForm } from "@/features/library/forms";
import { libraryKindLabel, libraryStatusLabel } from "@/features/library/library-options";
import { formatDateTime } from "@/features/projects/project-labels";
import { AccessNotice } from "@/features/workspace/access-notice";
import { loadWorkspaceAccess } from "@/lib/workspace";

type LibraryItemPageProps = {
  params: Promise<{ itemId: string }>;
};

export async function generateMetadata({ params }: LibraryItemPageProps): Promise<Metadata> {
  const { itemId } = await params;
  const access = await loadWorkspaceAccess();
  if (!access.ok || !isUuid(itemId)) return { title: "Recurso" };
  const item = await getLibraryItem(access.data.db, itemId);
  return { title: item.ok && item.data ? item.data.name : "Recurso" };
}

export default async function LibraryItemPage({ params }: LibraryItemPageProps) {
  const { itemId } = await params;
  const access = await loadWorkspaceAccess();
  if (!access.ok) return <AccessNotice access={access} />;
  if (!isUuid(itemId)) notFound();

  const result = await getLibraryItem(access.data.db, itemId);
  if (!result.ok) {
    return (
      <div className="page">
        <EmptyState
          title="No se pudo abrir el recurso"
          description="Intenta de nuevo en un momento."
        />
      </div>
    );
  }
  if (!result.data || result.data.workspaceId !== access.data.workspace.id) notFound();
  const item = result.data;

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Migas de pan">
        <Link className="data-link" href="/biblioteca">
          Biblioteca
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{item.name}</span>
      </nav>

      <header className="page__header">
        <div className="page__title-row">
          <h2>{item.name}</h2>
          <Badge tone={item.status === "published" ? "accent" : "neutral"}>
            {libraryStatusLabel(item.status)}
          </Badge>
        </div>
        <p>
          {libraryKindLabel(item.kind)} · {item.slug} · actualizado {formatDateTime(item.updatedAt)}
        </p>
      </header>

      <Panel
        title="Editar recurso"
        description="Los cambios se guardan en la base de datos del espacio."
      >
        <EditLibraryItemForm item={item} />
      </Panel>

      <Panel
        title="Zona de riesgo"
        description="Las acciones de esta sección no se pueden deshacer."
      >
        <DeleteLibraryItemForm itemId={item.id} itemName={item.name} />
      </Panel>
    </div>
  );
}
