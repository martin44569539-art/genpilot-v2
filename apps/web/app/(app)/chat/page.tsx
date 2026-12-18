import type { Metadata } from "next";
import {
  CHAT_MODES,
  CHAT_MODE_CONFIG,
  getConversationDetails,
  listChatProviders,
  listConversations,
} from "@genpilot/chat";
import { listApplications } from "@genpilot/database";
import { listWorkspaceProjects } from "@genpilot/project-manager";
import { ChatWorkspace } from "@/features/chat/chat-workspace";
import { AccessNotice } from "@/features/workspace/access-notice";
import { loadWorkspaceAccess } from "@/lib/workspace";

export const metadata: Metadata = { title: "Chat" };

type ChatPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ChatPage({ searchParams }: ChatPageProps) {
  const access = await loadWorkspaceAccess();
  if (!access.ok) return <AccessNotice access={access} />;

  const params = await searchParams;
  const requestedId = typeof params.c === "string" ? params.c : "";

  const conversationsResult = await listConversations(
    access.data.db,
    access.data.workspace.id,
    "all",
  );
  const conversations = conversationsResult.ok ? conversationsResult.data : [];

  const candidateId =
    requestedId || conversations.find((conversation) => conversation.status === "active")?.id || "";
  let selectedConversation = null;
  let selectedMessages: readonly unknown[] = [];
  if (candidateId) {
    const details = await getConversationDetails(access.data.db, candidateId);
    if (details.ok) {
      selectedConversation = details.data.conversation;
      selectedMessages = details.data.messages;
    }
  }

  const projectsResult = await listWorkspaceProjects(access.data.db, access.data.workspace.id);
  const projects = (projectsResult.ok ? projectsResult.data : []).map((project) => ({
    id: project.id,
    name: project.name,
  }));

  const applications: { id: string; name: string; projectId: string }[] = [];
  for (const project of projects) {
    const result = await listApplications(access.data.db, project.id);
    if (!result.ok) continue;
    for (const application of result.data) {
      applications.push({
        id: application.id,
        name: application.name,
        projectId: application.projectId,
      });
    }
  }

  const providers = listChatProviders();
  const modes = CHAT_MODES.map((id) => ({
    id,
    label: CHAT_MODE_CONFIG[id].label,
    description: CHAT_MODE_CONFIG[id].description,
  }));

  return (
    <div className="chat-page">
      <ChatWorkspace
        initialConversations={conversations.map((conversation) => ({
          id: conversation.id,
          title: conversation.title,
          status: conversation.status,
          projectId: conversation.projectId,
          applicationId: conversation.applicationId,
          updatedAt: conversation.updatedAt,
          createdAt: conversation.createdAt,
        }))}
        initialConversation={
          selectedConversation
            ? {
                id: selectedConversation.id,
                title: selectedConversation.title,
                status: selectedConversation.status,
                projectId: selectedConversation.projectId,
                applicationId: selectedConversation.applicationId,
                updatedAt: selectedConversation.updatedAt,
                createdAt: selectedConversation.createdAt,
              }
            : null
        }
        initialMessages={selectedMessages.map((message) => {
          const item = message as Record<string, unknown>;
          return {
            id: String(item.id ?? ""),
            conversationId: String(item.conversationId ?? ""),
            role: (item.role === "assistant"
              ? "assistant"
              : item.role === "system"
                ? "system"
                : item.role === "tool"
                  ? "tool"
                  : "user") as "user" | "assistant" | "system" | "tool",
            content: String(item.content ?? ""),
            status: (item.status === "pending" ||
            item.status === "streaming" ||
            item.status === "error" ||
            item.status === "cancelled"
              ? item.status
              : "completed") as "pending" | "streaming" | "completed" | "error" | "cancelled",
            requestId: typeof item.requestId === "string" ? item.requestId : null,
            errorCode: typeof item.errorCode === "string" ? item.errorCode : null,
            editedAt: typeof item.editedAt === "string" ? item.editedAt : null,
            metadata:
              typeof item.metadata === "object" &&
              item.metadata !== null &&
              !Array.isArray(item.metadata)
                ? (item.metadata as Record<string, unknown>)
                : {},
            createdAt: String(item.createdAt ?? ""),
          };
        })}
        projects={projects}
        applications={applications}
        providers={providers.map((provider) => ({
          id: provider.id,
          name: provider.name,
          configured: provider.configured,
          models: provider.models.map((model) => ({
            id: model.id,
            displayName: model.displayName,
          })),
        }))}
        modes={modes}
      />
    </div>
  );
}
