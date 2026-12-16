import type { DatabaseClient, Filter, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  compact,
  deleteRow,
  readJsonObject,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
  updateRow,
} from "./support";
import type {
  JsonObject,
  LibraryItem,
  LibraryItemKind,
  LibraryItemStatus,
} from "../types/entities";

function toLibraryItem(row: Row): LibraryItem {
  return {
    id: readString(row, "id"),
    workspaceId: readString(row, "workspace_id"),
    kind: readString(row, "kind") as LibraryItemKind,
    name: readString(row, "name"),
    slug: readString(row, "slug"),
    description: readString(row, "description"),
    content: readJsonObject(row, "content"),
    status: readString(row, "status") as LibraryItemStatus,
    createdBy: readString(row, "created_by"),
    createdAt: readTimestamp(row, "created_at"),
    updatedAt: readTimestamp(row, "updated_at"),
  };
}

export type CreateLibraryItemInput = {
  workspaceId: string;
  kind: LibraryItemKind;
  name: string;
  slug: string;
  description?: string;
  content?: JsonObject;
  status?: LibraryItemStatus;
  createdBy: string;
};

export async function createLibraryItem(
  client: DatabaseClient,
  input: CreateLibraryItemInput,
): Promise<DatabaseResult<LibraryItem>> {
  const result = await client.insert("library_items", {
    workspace_id: input.workspaceId,
    kind: input.kind,
    name: input.name,
    slug: input.slug,
    description: input.description ?? "",
    content: input.content ?? {},
    status: input.status ?? "draft",
    created_by: input.createdBy,
  });
  if (!result.ok) return result;
  return { ok: true, data: toLibraryItem(result.data) };
}

export async function getLibraryItem(
  client: DatabaseClient,
  itemId: string,
): Promise<DatabaseResult<LibraryItem | null>> {
  return selectOne(client, "library_items", itemId, toLibraryItem);
}

export async function listLibraryItems(
  client: DatabaseClient,
  workspaceId: string,
  filter?: { kind?: LibraryItemKind; status?: LibraryItemStatus },
): Promise<DatabaseResult<LibraryItem[]>> {
  const match: Filter = { workspace_id: workspaceId };
  if (filter?.kind) match.kind = filter.kind;
  if (filter?.status) match.status = filter.status;
  return selectMany(
    client,
    "library_items",
    { match, orderBy: { column: "created_at", ascending: false } },
    toLibraryItem,
  );
}

export async function updateLibraryItem(
  client: DatabaseClient,
  itemId: string,
  patch: {
    name?: string;
    slug?: string;
    kind?: LibraryItemKind;
    description?: string;
    content?: JsonObject;
    status?: LibraryItemStatus;
  },
): Promise<DatabaseResult<LibraryItem>> {
  const values = compact({
    name: patch.name,
    slug: patch.slug,
    kind: patch.kind,
    description: patch.description,
    content: patch.content,
    status: patch.status,
  });
  return updateRow(client, "library_items", { id: itemId }, values, toLibraryItem);
}

export async function deleteLibraryItem(
  client: DatabaseClient,
  itemId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "library_items", { id: itemId });
}
