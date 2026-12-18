import type { DatabaseClient, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  compact,
  deleteRow,
  readJsonObject,
  readNullableString,
  readNullableTimestamp,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
  updateRow,
} from "./support";
import type {
  Conversation,
  ConversationStatus,
  JsonObject,
  Message,
  MessageRole,
  MessageStatus,
} from "../types/entities";

function toConversation(row: Row): Conversation {
  return {
    id: readString(row, "id"),
    workspaceId: readString(row, "workspace_id"),
    projectId: readNullableString(row, "project_id"),
    applicationId: readNullableString(row, "application_id"),
    title: readString(row, "title"),
    status: readString(row, "status") as ConversationStatus,
    archivedAt: readNullableTimestamp(row, "archived_at"),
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
    status: readString(row, "status") as MessageStatus,
    requestId: readNullableString(row, "request_id"),
    errorCode: readNullableString(row, "error_code"),
    editedAt: readNullableTimestamp(row, "edited_at"),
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

export type ListConversationsOptions = {
  status?: ConversationStatus | "all";
};

export async function listConversations(
  client: DatabaseClient,
  workspaceId: string,
  options: ListConversationsOptions = {},
): Promise<DatabaseResult<Conversation[]>> {
  const status = options.status ?? "active";
  const match: Record<string, string> = { workspace_id: workspaceId };
  if (status !== "all") match.status = status;
  return selectMany(
    client,
    "conversations",
    { match, orderBy: { column: "updated_at", ascending: false } },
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

export type UpdateConversationInput = {
  title?: string;
  projectId?: string | null;
  applicationId?: string | null;
  status?: ConversationStatus;
  archivedAt?: string | null;
};

export async function updateConversation(
  client: DatabaseClient,
  conversationId: string,
  patch: UpdateConversationInput,
): Promise<DatabaseResult<Conversation>> {
  const values = compact({
    title: patch.title,
    project_id: patch.projectId,
    application_id: patch.applicationId,
    status: patch.status,
    archived_at: patch.archivedAt,
  });
  return updateRow(client, "conversations", { id: conversationId }, values, toConversation);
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
  status?: MessageStatus;
  requestId?: string | null;
  errorCode?: string | null;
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
    status: input.status ?? "completed",
    request_id: input.requestId ?? null,
    error_code: input.errorCode ?? null,
    metadata: input.metadata ?? {},
    created_by: input.createdBy ?? null,
  });
  if (!result.ok) return result;
  return { ok: true, data: toMessage(result.data) };
}

export async function getMessage(
  client: DatabaseClient,
  messageId: string,
): Promise<DatabaseResult<Message | null>> {
  return selectOne(client, "messages", messageId, toMessage);
}

export async function findMessageByRequestId(
  client: DatabaseClient,
  conversationId: string,
  requestId: string,
): Promise<DatabaseResult<Message | null>> {
  const result = await client.select("messages", {
    match: { conversation_id: conversationId, request_id: requestId },
    orderBy: { column: "created_at", ascending: true },
    limit: 1,
  });
  if (!result.ok) return result;
  const row = result.data[0];
  return { ok: true, data: row ? toMessage(row) : null };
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

export type UpdateMessageInput = {
  content?: string;
  status?: MessageStatus;
  errorCode?: string | null;
  editedAt?: string | null;
  metadata?: JsonObject;
};

export async function updateMessage(
  client: DatabaseClient,
  messageId: string,
  patch: UpdateMessageInput,
): Promise<DatabaseResult<Message>> {
  const values = compact({
    content: patch.content,
    status: patch.status,
    error_code: patch.errorCode,
    edited_at: patch.editedAt,
    metadata: patch.metadata,
  });
  return updateRow(client, "messages", { id: messageId }, values, toMessage);
}

export async function deleteMessage(
  client: DatabaseClient,
  messageId: string,
): Promise<DatabaseResult<boolean>> {
  return deleteRow(client, "messages", { id: messageId });
}
