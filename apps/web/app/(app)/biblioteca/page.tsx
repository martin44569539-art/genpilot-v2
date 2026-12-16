import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState, Panel } from "@genpilot/ui";
import { libraryStoragePath, listLibraryItems } from "@genpilot/database";
import { CreateLibraryItemForm } from "@/features/library/forms";
import {
  filterLibraryItems,
  isLibraryKind,
  isLibraryStatus,
  libraryKindLabel,
  libraryStatusLabel,
} from "@/features/library/library-options";
import { LibraryToolbar } from "@/features/library/library-toolbar";
import { UploadFileForm } from "@/features/data/data-forms";
import { formatDateTime } from "@/features/projects/project-labels";
import { AccessNotice } from "@/features/workspace/access-notice";
import { loadWorkspaceAccess } from "@/lib/workspace";
import { createLibraryDownloadUrl, listLibraryFiles } from "@/lib/supabase/storage-gateway";
import type { ServerSupabaseClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Biblioteca" };

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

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

type LibraryPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
  const access = await loadWorkspaceAccess();
  if (!access.ok) return <AccessNotice access={access} />;

  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : "";
  const rawKind = typeof params.kind === "string" ? params.kind : "";
  const rawStatus = typeof params.status === "string" ? params.status : "";
  const kind = isLibraryKind(rawKind) ? rawKind : "";
  const status = isLibraryStatus(rawStatus) ? rawStatus : "";

  const { db, workspace, supabase } = access.data;
  const [itemsResult, files] = await Promise.all([
    listLibraryItems(db, workspace.id, {
      ...(kind ? { kind } : {}),
      ...(status ? { status } : {}),
    }),
    readLibraryFiles(supabase, workspace.id),
  ]);

  if (!itemsResult.ok) {
    return (
      <div className="page">
        <EmptyState
          title="No se pudo leer la biblioteca"
          description="Intenta de nuevo en un momento."
        />
      </div>
    );
  }

  const items = filterLibraryItems(itemsResult.data, { query });
  const filtering = query.trim().length > 0 || kind.length > 0 || status.length > 0;

  return (
    <div className="page">
      <header className="page__header">
        <h2>Biblioteca de recursos</h2>
        <p>Plantillas, componentes, prompts y archivos reutilizables de «{workspace.name}».</p>
      </header>

      <Panel title="Buscar y filtrar" description="Filtra los recursos por texto, tipo o estado.">
        <LibraryToolbar values={{ query, kind, status }} />
      </Panel>

      <Panel
        title="Recursos"
        description={`${items.length} ${items.length === 1 ? "recurso" : "recursos"}${
          filtering ? " con los filtros actuales" : ""
        }.`}
      >
        {items.length === 0 ? (
          <EmptyState
            title={filtering ? "Sin resultados" : "Todavía no hay recursos"}
            description={
              filtering
                ? "Prueba con otro texto o cambia los filtros."
                : "Crea el primer recurso en el formulario de abajo."
            }
            action={
              filtering ? (
                <Link className="action-link" href="/biblioteca">
                  Limpiar filtros
                </Link>
              ) : undefined
            }
          />
        ) : (
          <ul className="workspace-list">
            {items.map((item) => (
              <li key={item.id} className="workspace-list__item">
                <div className="workspace-list__main">
                  <Link className="data-link workspace-list__title" href={`/biblioteca/${item.id}`}>
                    {item.name}
                  </Link>
                  {item.description ? (
                    <p className="workspace-list__text">{item.description}</p>
                  ) : null}
                  <span className="data-meta">
                    {libraryKindLabel(item.kind)} · {item.slug} · actualizado{" "}
                    {formatDateTime(item.updatedAt)}
                  </span>
                </div>
                <Badge tone={item.status === "published" ? "accent" : "neutral"}>
                  {libraryStatusLabel(item.status)}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title="Nuevo recurso"
        description="El recurso se guarda en la biblioteca del espacio actual."
      >
        <CreateLibraryItemForm />
      </Panel>

      <Panel
        title="Archivos"
        description="Bucket privado library, carpeta del espacio y URLs firmadas de 60 segundos."
      >
        {files.length === 0 ? (
          <p className="data-empty">Todavía no hay archivos en este espacio.</p>
        ) : (
          <ul className="workspace-list">
            {files.map((file) => (
              <li key={file.name} className="workspace-list__item">
                <div className="workspace-list__main">
                  {file.url ? (
                    <a
                      className="data-link workspace-list__title"
                      href={file.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {file.name}
                    </a>
                  ) : (
                    <span className="workspace-list__title">{file.name}</span>
                  )}
                </div>
                <span className="data-meta">{formatSize(file.size)}</span>
              </li>
            ))}
          </ul>
        )}
        <h3 className="data-subtitle">Subir archivo</h3>
        <UploadFileForm workspaceId={workspace.id} />
      </Panel>
    </div>
  );
}
