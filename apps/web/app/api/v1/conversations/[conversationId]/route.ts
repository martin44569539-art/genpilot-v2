import {
  deleteConversation,
  getConversationDetails,
  renameConversation,
  setConversationStatus,
  updateConversationLinks,
} from "@genpilot/chat";
import type { ConversationStatus } from "@genpilot/database";
import { errorResponse, okResponse } from "@/lib/api/guard";
import { chatErrorResponse, openChatApi, readJsonBody, rejectUnknownFields } from "@/lib/chat";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ conversationId: string }> };

/** Returns the conversation with its full chronological history. */
export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  const access = await openChatApi(false);
  if (!access.ok) return access.response;
  const { conversationId } = await context.params;

  const result = await getConversationDetails(access.access.db, conversationId);
  if (!result.ok) return chatErrorResponse(result.error);
  return okResponse({
    conversation: result.data.conversation,
    messages: result.data.messages,
  });
}

/** Renames, archives/restores or links the conversation to a project/application. */
export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  const access = await openChatApi(true);
  if (!access.ok) return access.response;
  const { conversationId } = await context.params;

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;
  const unknown = rejectUnknownFields(body, ["title", "status", "projectId", "applicationId"]);
  if (unknown) return errorResponse(400, "invalid_request", unknown);

  let conversation = null;

  if (body.title !== undefined) {
    if (typeof body.title !== "string") {
      return errorResponse(400, "invalid_request", "El título debe ser texto.");
    }
    const result = await renameConversation(access.access.db, conversationId, body.title);
    if (!result.ok) return chatErrorResponse(result.error);
    conversation = result.data;
  }

  if (body.status !== undefined) {
    if (body.status !== "active" && body.status !== "archived") {
      return errorResponse(400, "invalid_request", "Estado no válido.");
    }
    const result = await setConversationStatus(
      access.access.db,
      conversationId,
      body.status as ConversationStatus,
    );
    if (!result.ok) return chatErrorResponse(result.error);
    conversation = result.data;
  }

  if (body.projectId !== undefined || body.applicationId !== undefined) {
    const parseLink = (value: unknown): string | null | undefined => {
      if (value === undefined) return undefined;
      if (value === null || value === "") return null;
      if (typeof value === "string") return value;
      return "invalid";
    };
    const projectId = parseLink(body.projectId);
    const applicationId = parseLink(body.applicationId);
    if (projectId === "invalid" || applicationId === "invalid") {
      return errorResponse(400, "invalid_request", "Los identificadores deben ser texto o nulo.");
    }
    const result = await updateConversationLinks(access.access.db, conversationId, {
      projectId,
      applicationId,
    });
    if (!result.ok) return chatErrorResponse(result.error);
    conversation = result.data;
  }

  if (!conversation) {
    return errorResponse(400, "invalid_request", "No hay campos para actualizar.");
  }
  return okResponse(conversation);
}

/** Deletes a conversation and its messages. */
export async function DELETE(_request: Request, context: RouteContext): Promise<Response> {
  const access = await openChatApi(true);
  if (!access.ok) return access.response;
  const { conversationId } = await context.params;

  const result = await deleteConversation(access.access.db, conversationId);
  if (!result.ok) return chatErrorResponse(result.error);
  return new Response(null, { status: 204 });
}
