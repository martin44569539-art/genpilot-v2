import type { DatabaseClient, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  deleteRow,
  readJsonObject,
  readNumber,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
} from "./support";
import type { KnowledgeChunk } from "../types/entities";

function toKnowledgeChunk(row: Row): KnowledgeChunk {
  return {
    id: readString(row, "id"),
    sourceId: readString(row, "source_id"),
    chunkIndex: readNumber(row, "chunk_index"),
    content: readString(row, "content"),
    metadata: readJsonObject(row, "metadata"),
    createdAt: readTimestamp(row, "created_at"),
  };
}

export type CreateKnowledgeChunkInput = {
  sourceId: string;
  chunkIndex: number;
  content: string;
  metadata?: Record<string, unknown>;
};

export async function createKnowledgeChunk(
  client: DatabaseClient,
  input: CreateKnowledgeChunkInput,
): Promise<DatabaseResult<KnowledgeChunk>> {
  const result = await client.insert("knowledge_chunks", {
    source_id: input.sourceId,
    chunk_index: input.chunkIndex,
    content: input.content,
    metadata: input.metadata ?? {},
  });
  if (!result.ok) return result;
  return { ok: true, data: toKnowledgeChunk(result.data) };
}

export async function getKnowledgeChunk(
  client: DatabaseClient,
  chunkId: string,
): Promise<DatabaseResult<KnowledgeChunk | null>> {
  return selectOne(client, "knowledge_chunks", chunkId, toKnowledgeChunk);
}

export async function listKnowledgeChunksBySource(
  client: DatabaseClient,
  sourceId: string,
): Promise<DatabaseResult<KnowledgeChunk[]>> {
  return selectMany(
    client,
    "knowledge_chunks",
    { match: { source_id: sourceId }, orderBy: { column: "chunk_index", ascending: true } },
    toKnowledgeChunk,
  );
}

export async function deleteKnowledgeChunksBySource(
  client: DatabaseClient,
  sourceId: string,
): Promise<DatabaseResult<boolean>> {
  const result = await client.delete("knowledge_chunks", { source_id: sourceId });
  if (!result.ok) return result;
  return { ok: true, data: true };
}

export async function deleteKnowledgeChunk(
  client: DatabaseClient,
  chunkId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "knowledge_chunks", { id: chunkId });
}
