import type { DatabaseClient, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  deleteRow,
  readJsonObject,
  readNullableString,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
  updateRow,
} from "./support";
import type { Conversation, JsonObject, Message, MessageRole } from "../types/entities";

function toConversation(row: Row): Conversation {
  return {
    id: readString(row, "id"),
    workspaceId: readString(row, "workspace_id"),
    projectId: readNullableString(row, "project_id"),
    applicationId: readNullableString(row, "application_id"),
    title: readString(row, "title"),
    createdBy: readString(row, "created_by"),
    createdAt: readTimestamp(row, "created_at"),
    updatedAt: readTimestamp(row, "updated_at"),
  };
}

function toMessage(row: Row): Message {
  return {
    id: readString(row, "id"),
    conversationId: readString(row, "conversation_id"),
    role: readString(row, "role") as MessageRole,
    content: readString(row, "content"),
    metadata: readJsonObject(row, "metadata"),
    createdBy: readNullableString(row, "created_by"),
    createdAt: readTimestamp(row, "created_at"),
  };
}

export type CreateConversationInput = {
  workspaceId: string;
  title?: string;
  projectId?: string | null;
  applicationId?: string | null;
  createdBy: string;
};

export async function createConversation(
  client: DatabaseClient,
  input: CreateConversationInput,
): Promise<DatabaseResult<Conversation>> {
  const result = await client.insert("conversations", {
    workspace_id: input.workspaceId,
    project_id: input.projectId ?? null,
    application_id: input.applicationId ?? null,
    title: input.title ?? "New conversation",
    created_by: input.createdBy,
  });
  if (!result.ok) return result;
  return { ok: true, data: toConversation(result.data) };
}

export async function getConversation(
  client: DatabaseClient,
  conversationId: string,
): Promise<DatabaseResult<Conversation | null>> {
  return selectOne(client, "conversations", conversationId, toConversation);
}

export async function listConversations(
  client: DatabaseClient,
  workspaceId: string,
): Promise<DatabaseResult<Conversation[]>> {
  return selectMany(
    client,
    "conversations",
    { match: { workspace_id: workspaceId }, orderBy: { column: "updated_at", ascending: false } },
    toConversation,
  );
}

export async function renameConversation(
  client: DatabaseClient,
  conversationId: string,
  title: string,
): Promise<DatabaseResult<Conversation>> {
  return updateRow(client, "conversations", { id: conversationId }, { title }, toConversation);
}

export async function deleteConversation(
  client: DatabaseClient,
  conversationId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "conversations", { id: conversationId });
}

export type AppendMessageInput = {
  conversationId: string;
  role: MessageRole;
  content: string;
  metadata?: JsonObject;
  createdBy?: string | null;
};

export async function appendMessage(
  client: DatabaseClient,
  input: AppendMessageInput,
): Promise<DatabaseResult<Message>> {
  const result = await client.insert("messages", {
    conversation_id: input.conversationId,
    role: input.role,
    content: input.content,
    metadata: input.metadata ?? {},
    created_by: input.createdBy ?? null,
  });
  if (!result.ok) return result;
  return { ok: true, data: toMessage(result.data) };
}

export async function listMessages(
  client: DatabaseClient,
  conversationId: string,
): Promise<DatabaseResult<Message[]>> {
  return selectMany(
    client,
    "messages",
    {
      match: { conversation_id: conversationId },
      orderBy: { column: "created_at", ascending: true },
    },
    toMessage,
  );
}
