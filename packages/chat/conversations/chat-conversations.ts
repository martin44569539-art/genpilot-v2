import {
  createConversation as insertConversation,
  deleteConversation as removeConversation,
  getApplication,
  getConversation,
  getProject,
  listConversations as selectConversations,
  listMessages,
  updateConversation,
  type Conversation,
  type ConversationStatus,
  type DatabaseClient,
  type Message,
} from "@genpilot/database";
import { isUuid } from "@genpilot/shared";
import {
  chatFailure,
  databaseResult,
  validationFailure,
  type ChatIssue,
  type ChatResult,
} from "../src/result";
import { recoverInterruptedMessages } from "../messages/chat-messages";

export const CONVERSATION_TITLE_MAX_LENGTH = 200;
export const DEFAULT_CONVERSATION_TITLE = "Nueva conversación";

export type CreateConversationCommand = {
  workspaceId: string;
  createdBy: string;
  title?: string;
  projectId?: string | null;
  applicationId?: string | null;
};

function checkTitle(value: string): { title?: string; issue?: ChatIssue } {
  const title = value.trim();
  if (title.length === 0) return { issue: { field: "title", message: "Escribe un título." } };
  if (title.length > CONVERSATION_TITLE_MAX_LENGTH) {
    return {
      issue: {
        field: "title",
        message: `El título llega a ${CONVERSATION_TITLE_MAX_LENGTH} caracteres como máximo.`,
      },
    };
  }
  return { title };
}

function checkOptionalLink(
  value: string | null | undefined,
  field: "projectId" | "applicationId",
): ChatIssue | null {
  if (value === undefined || value === null || value === "") return null;
  if (!isUuid(value)) return { field, message: "El identificador no es válido." };
  return null;
}

export async function createConversation(
  client: DatabaseClient,
  command: CreateConversationCommand,
): Promise<ChatResult<Conversation>> {
  const issues: ChatIssue[] = [];
  if (!isUuid(command.workspaceId)) {
    issues.push({ field: "workspaceId", message: "Espacio no válido." });
  }
  if (!isUuid(command.createdBy)) {
    issues.push({ field: "createdBy", message: "Usuario no válido." });
  }
  let title = DEFAULT_CONVERSATION_TITLE;
  if (command.title !== undefined) {
    const checked = checkTitle(command.title);
    if (checked.issue) issues.push(checked.issue);
    if (checked.title) title = checked.title;
  }
  const projectIssue = checkOptionalLink(command.projectId, "projectId");
  if (projectIssue) issues.push(projectIssue);
  const applicationIssue = checkOptionalLink(command.applicationId, "applicationId");
  if (applicationIssue) issues.push(applicationIssue);
  if (issues.length > 0) return validationFailure(issues);

  // Association targets must exist in the same workspace. RLS hides foreign rows.
  if (command.projectId) {
    const project = await getProject(client, command.projectId);
    if (!project.ok) return databaseResult(project);
    if (!project.data || project.data.workspaceId !== command.workspaceId) {
      return validationFailure([
        { field: "projectId", message: "El proyecto no existe en este espacio." },
      ]);
    }
  }
  if (command.applicationId) {
    const application = await getApplication(client, command.applicationId);
    if (!application.ok) return databaseResult(application);
    if (!application.data) {
      return validationFailure([
        { field: "applicationId", message: "La aplicación no existe en este espacio." },
      ]);
    }
  }

  const result = await insertConversation(client, {
    workspaceId: command.workspaceId,
    title,
    projectId: command.projectId ?? null,
    applicationId: command.applicationId ?? null,
    createdBy: command.createdBy,
  });
  return databaseResult(result);
}

export async function listConversations(
  client: DatabaseClient,
  workspaceId: string,
  status: ConversationStatus | "all" = "active",
): Promise<ChatResult<Conversation[]>> {
  if (!isUuid(workspaceId)) {
    return validationFailure([{ field: "workspaceId", message: "Espacio no válido." }]);
  }
  const result = await selectConversations(client, workspaceId, { status });
  return databaseResult(result);
}

export type ConversationDetails = {
  conversation: Conversation;
  messages: Message[];
  recovered: number;
};

/** Loads one conversation with its messages and repairs interrupted answers. */
export async function getConversationDetails(
  client: DatabaseClient,
  conversationId: string,
): Promise<ChatResult<ConversationDetails>> {
  if (!isUuid(conversationId)) {
    return validationFailure([{ field: "conversationId", message: "Conversación no válida." }]);
  }
  const conversation = await getConversation(client, conversationId);
  if (!conversation.ok) return databaseResult(conversation);
  if (!conversation.data) return chatFailure("not_found");

  const recovered = await recoverInterruptedMessages(client, conversationId);
  if (!recovered.ok) return recovered;

  const messages = await listMessages(client, conversationId);
  if (!messages.ok) return databaseResult(messages);

  return {
    ok: true,
    data: {
      conversation: conversation.data,
      messages: messages.data,
      recovered: recovered.data,
    },
  };
}

export async function renameConversation(
  client: DatabaseClient,
  conversationId: string,
  title: string,
): Promise<ChatResult<Conversation>> {
  if (!isUuid(conversationId)) {
    return validationFailure([{ field: "conversationId", message: "Conversación no válida." }]);
  }
  const checked = checkTitle(title);
  if (checked.issue || !checked.title)
    return validationFailure(checked.issue ? [checked.issue] : []);

  const current = await getConversation(client, conversationId);
  if (!current.ok) return databaseResult(current);
  if (!current.data) return chatFailure("not_found");

  const result = await updateConversation(client, conversationId, { title: checked.title });
  return databaseResult(result);
}

export async function setConversationStatus(
  client: DatabaseClient,
  conversationId: string,
  status: ConversationStatus,
): Promise<ChatResult<Conversation>> {
  if (!isUuid(conversationId)) {
    return validationFailure([{ field: "conversationId", message: "Conversación no válida." }]);
  }
  if (status !== "active" && status !== "archived") {
    return validationFailure([{ field: "status", message: "Estado no válido." }]);
  }
  const current = await getConversation(client, conversationId);
  if (!current.ok) return databaseResult(current);
  if (!current.data) return chatFailure("not_found");

  const result = await updateConversation(client, conversationId, {
    status,
    archivedAt: status === "archived" ? new Date().toISOString() : null,
  });
  return databaseResult(result);
}

export type UpdateConversationLinksCommand = {
  projectId?: string | null;
  applicationId?: string | null;
};

export async function updateConversationLinks(
  client: DatabaseClient,
  conversationId: string,
  command: UpdateConversationLinksCommand,
): Promise<ChatResult<Conversation>> {
  if (!isUuid(conversationId)) {
    return validationFailure([{ field: "conversationId", message: "Conversación no válida." }]);
  }
  const issues: ChatIssue[] = [];
  const projectIssue = checkOptionalLink(command.projectId, "projectId");
  if (projectIssue) issues.push(projectIssue);
  const applicationIssue = checkOptionalLink(command.applicationId, "applicationId");
  if (applicationIssue) issues.push(applicationIssue);
  if (issues.length > 0) return validationFailure(issues);

  const current = await getConversation(client, conversationId);
  if (!current.ok) return databaseResult(current);
  if (!current.data) return chatFailure("not_found");

  if (command.projectId) {
    const project = await getProject(client, command.projectId);
    if (!project.ok) return databaseResult(project);
    if (!project.data || project.data.workspaceId !== current.data.workspaceId) {
      return validationFailure([
        { field: "projectId", message: "El proyecto no existe en este espacio." },
      ]);
    }
  }
  if (command.applicationId) {
    const application = await getApplication(client, command.applicationId);
    if (!application.ok) return databaseResult(application);
    if (!application.data) {
      return validationFailure([
        { field: "applicationId", message: "La aplicación no existe en este espacio." },
      ]);
    }
  }

  const result = await updateConversation(client, conversationId, {
    projectId: command.projectId === undefined ? current.data.projectId : command.projectId,
    applicationId:
      command.applicationId === undefined ? current.data.applicationId : command.applicationId,
  });
  return databaseResult(result);
}

export async function deleteConversation(
  client: DatabaseClient,
  conversationId: string,
): Promise<ChatResult<boolean>> {
  if (!isUuid(conversationId)) {
    return validationFailure([{ field: "conversationId", message: "Conversación no válida." }]);
  }
  const current = await getConversation(client, conversationId);
  if (!current.ok) return databaseResult(current);
  if (!current.data) return chatFailure("not_found");
  const result = await removeConversation(client, conversationId);
  return databaseResult(result);
}
