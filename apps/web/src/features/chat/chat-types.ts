export type ChatStatus = "pending" | "streaming" | "completed" | "error" | "cancelled";

export type ChatRole = "user" | "assistant" | "system" | "tool";

export type ChatConversation = {
  id: string;
  title: string;
  status: "active" | "archived";
  projectId: string | null;
  applicationId: string | null;
  updatedAt: string;
  createdAt: string;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  role: ChatRole;
  content: string;
  status: ChatStatus;
  requestId: string | null;
  errorCode: string | null;
  editedAt: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type ChatProviderOption = {
  id: string;
  name: string;
  configured: boolean;
  models: { id: string; displayName: string }[];
};

export type ChatModeOption = {
  id: string;
  label: string;
  description: string;
};

export type ChatProjectOption = { id: string; name: string };
export type ChatApplicationOption = { id: string; name: string; projectId: string };

export type ChatErrorShape = { code: string; message: string; retryable?: boolean };

export function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function isChatStatus(value: unknown): value is ChatStatus {
  return (
    value === "pending" ||
    value === "streaming" ||
    value === "completed" ||
    value === "error" ||
    value === "cancelled"
  );
}

export function toChatConversation(value: unknown): ChatConversation | null {
  const record = asRecord(value);
  if (!record || typeof record.id !== "string") return null;
  return {
    id: record.id,
    title: typeof record.title === "string" ? record.title : "Nueva conversación",
    status: record.status === "archived" ? "archived" : "active",
    projectId: typeof record.projectId === "string" ? record.projectId : null,
    applicationId: typeof record.applicationId === "string" ? record.applicationId : null,
    updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : new Date().toISOString(),
    createdAt: typeof record.createdAt === "string" ? record.createdAt : new Date().toISOString(),
  };
}

export function toChatMessage(value: unknown): ChatMessage | null {
  const record = asRecord(value);
  if (!record || typeof record.id !== "string") return null;
  const role = record.role;
  if (role !== "user" && role !== "assistant" && role !== "system" && role !== "tool") {
    return null;
  }
  return {
    id: record.id,
    conversationId: typeof record.conversationId === "string" ? record.conversationId : "",
    role,
    content: typeof record.content === "string" ? record.content : "",
    status: isChatStatus(record.status) ? record.status : "completed",
    requestId: typeof record.requestId === "string" ? record.requestId : null,
    errorCode: typeof record.errorCode === "string" ? record.errorCode : null,
    editedAt: typeof record.editedAt === "string" ? record.editedAt : null,
    metadata: asRecord(record.metadata) ?? {},
    createdAt: typeof record.createdAt === "string" ? record.createdAt : new Date().toISOString(),
  };
}

export function toChatError(value: unknown): ChatErrorShape | null {
  const record = asRecord(value);
  if (!record || typeof record.code !== "string" || typeof record.message !== "string") return null;
  return {
    code: record.code,
    message: record.message,
    retryable: typeof record.retryable === "boolean" ? record.retryable : undefined,
  };
}
