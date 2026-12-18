import type { DatabaseClient, Filter, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  compact,
  deleteRow,
  readJsonObject,
  readNullableString,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
  updateRow,
} from "./support";
import type {
  KnowledgeSource,
  KnowledgeSourceKind,
  KnowledgeSourceStatus,
} from "../types/entities";

function toKnowledgeSource(row: Row): KnowledgeSource {
  return {
    id: readString(row, "id"),
    agentId: readString(row, "agent_id"),
    kind: readString(row, "kind") as KnowledgeSourceKind,
    title: readString(row, "title"),
    content: readJsonObject(row, "content"),
    status: readString(row, "status") as KnowledgeSourceStatus,
    errorMessage: readNullableString(row, "error_message"),
    createdBy: readString(row, "created_by"),
    createdAt: readTimestamp(row, "created_at"),
    updatedAt: readTimestamp(row, "updated_at"),
  };
}

export type CreateKnowledgeSourceInput = {
  agentId: string;
  kind?: KnowledgeSourceKind;
  title: string;
  content?: Record<string, unknown>;
  status?: KnowledgeSourceStatus;
  errorMessage?: string | null;
  createdBy: string;
};

export async function createKnowledgeSource(
  client: DatabaseClient,
  input: CreateKnowledgeSourceInput,
): Promise<DatabaseResult<KnowledgeSource>> {
  const result = await client.insert("knowledge_sources", {
    agent_id: input.agentId,
    kind: input.kind ?? "document",
    title: input.title,
    content: input.content ?? {},
    status: input.status ?? "pending",
    error_message: input.errorMessage ?? null,
    created_by: input.createdBy,
  });
  if (!result.ok) return result;
  return { ok: true, data: toKnowledgeSource(result.data) };
}

export async function getKnowledgeSource(
  client: DatabaseClient,
  sourceId: string,
): Promise<DatabaseResult<KnowledgeSource | null>> {
  return selectOne(client, "knowledge_sources", sourceId, toKnowledgeSource);
}

export async function listKnowledgeSources(
  client: DatabaseClient,
  agentId: string,
  filter?: { kind?: KnowledgeSourceKind; status?: KnowledgeSourceStatus },
): Promise<DatabaseResult<KnowledgeSource[]>> {
  const match: Filter = { agent_id: agentId };
  if (filter?.kind) match.kind = filter.kind;
  if (filter?.status) match.status = filter.status;
  return selectMany(
    client,
    "knowledge_sources",
    { match, orderBy: { column: "created_at", ascending: false } },
    toKnowledgeSource,
  );
}

export async function updateKnowledgeSource(
  client: DatabaseClient,
  sourceId: string,
  patch: {
    kind?: KnowledgeSourceKind;
    title?: string;
    content?: Record<string, unknown>;
    status?: KnowledgeSourceStatus;
    errorMessage?: string | null;
  },
): Promise<DatabaseResult<KnowledgeSource>> {
  const values = compact({
    kind: patch.kind,
    title: patch.title,
    content: patch.content,
    status: patch.status,
    error_message: patch.errorMessage,
  });
  return updateRow(client, "knowledge_sources", { id: sourceId }, values, toKnowledgeSource);
}

export async function deleteKnowledgeSource(
  client: DatabaseClient,
  sourceId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "knowledge_sources", { id: sourceId });
}
