import type { LibraryItem, LibraryItemKind, LibraryItemStatus } from "@genpilot/database";

export const LIBRARY_KIND_OPTIONS: ReadonlyArray<{ value: LibraryItemKind; label: string }> = [
  { value: "component", label: "Componente" },
  { value: "template", label: "Plantilla" },
  { value: "prompt", label: "Prompt" },
  { value: "asset", label: "Recurso gráfico" },
  { value: "snippet", label: "Fragmento de código" },
];

export const LIBRARY_STATUS_OPTIONS: ReadonlyArray<{ value: LibraryItemStatus; label: string }> = [
  { value: "draft", label: "Borrador" },
  { value: "published", label: "Publicado" },
  { value: "archived", label: "Archivado" },
];

export function isLibraryKind(value: string): value is LibraryItemKind {
  return LIBRARY_KIND_OPTIONS.some((option) => option.value === value);
}

export function isLibraryStatus(value: string): value is LibraryItemStatus {
  return LIBRARY_STATUS_OPTIONS.some((option) => option.value === value);
}

export function libraryKindLabel(kind: LibraryItemKind): string {
  return LIBRARY_KIND_OPTIONS.find((option) => option.value === kind)?.label ?? kind;
}

export function libraryStatusLabel(status: LibraryItemStatus): string {
  return LIBRARY_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
}

export type LibraryFilter = {
  query?: string;
  kind?: LibraryItemKind | "";
  status?: LibraryItemStatus | "";
};

/** Text filter for the library list. Pure and safe to unit test. */
export function filterLibraryItems(
  items: readonly LibraryItem[],
  filter: LibraryFilter = {},
): LibraryItem[] {
  const query = (filter.query ?? "").trim().toLowerCase();
  if (!query) return [...items];
  return items.filter(
    (item) =>
      item.name.toLowerCase().includes(query) ||
      item.slug.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query),
  );
}
