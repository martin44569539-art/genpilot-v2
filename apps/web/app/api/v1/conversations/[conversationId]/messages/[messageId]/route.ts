import { deleteMessage, editMessage } from "@genpilot/chat";
import { getMessage } from "@genpilot/database";
import { errorResponse, okResponse } from "@/lib/api/guard";
import { chatErrorResponse, openChatApi, readJsonBody, rejectUnknownFields } from "@/lib/chat";
import type { WorkspaceAccess } from "@/lib/workspace";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ conversationId: string; messageId: string }> };

async function assertMessageInConversation(
  context: WorkspaceAccess,
  conversationId: string,
  messageId: string,
): Promise<Response | null> {
  const message = await getMessage(context.db, messageId);
  if (!message.ok) return chatErrorResponse(message.error);
  if (!message.data || message.data.conversationId !== conversationId) {
    return errorResponse(404, "not_found", "El mensaje no existe en esta conversación.");
  }
  return null;
}

/** Edits a user message. */
export async function PATCH(request: Request, routeContext: RouteContext): Promise<Response> {
  const access = await openChatApi(true);
  if (!access.ok) return access.response;
  const { conversationId, messageId } = await routeContext.params;

  const inConversation = await assertMessageInConversation(
    access.access,
    conversationId,
    messageId,
  );
  if (inConversation) return inConversation;

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const unknown = rejectUnknownFields(parsed.body, ["content"]);
  if (unknown) return errorResponse(400, "invalid_request", unknown);
  if (typeof parsed.body.content !== "string") {
    return errorResponse(400, "invalid_request", "Falta el contenido del mensaje.");
  }

  const result = await editMessage(access.access.db, {
    messageId,
    content: parsed.body.content,
  });
  if (!result.ok) return chatErrorResponse(result.error);
  return okResponse(result.data);
}

/** Deletes a user message. */
export async function DELETE(_request: Request, routeContext: RouteContext): Promise<Response> {
  const access = await openChatApi(true);
  if (!access.ok) return access.response;
  const { conversationId, messageId } = await routeContext.params;

  const inConversation = await assertMessageInConversation(
    access.access,
    conversationId,
    messageId,
  );
  if (inConversation) return inConversation;

  const result = await deleteMessage(access.access.db, messageId);
  if (!result.ok) return chatErrorResponse(result.error);
  return new Response(null, { status: 204 });
}
