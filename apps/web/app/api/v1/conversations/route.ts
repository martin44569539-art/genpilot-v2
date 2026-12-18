import { createConversation, listConversations } from "@genpilot/chat";
import { errorResponse, okResponse } from "@/lib/api/guard";
import { chatErrorResponse, openChatApi, readJsonBody, rejectUnknownFields } from "@/lib/chat";

export const dynamic = "force-dynamic";

/** Lists the active conversations of the caller's workspace. */
export async function GET(): Promise<Response> {
  const context = await openChatApi(false);
  if (!context.ok) return context.response;

  const result = await listConversations(context.access.db, context.access.workspace.id, "active");
  if (!result.ok) return chatErrorResponse(result.error);
  return okResponse(result.data);
}

/** Creates a conversation, optionally linked to a project and application. */
export async function POST(request: Request): Promise<Response> {
  const context = await openChatApi(true);
  if (!context.ok) return context.response;

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const unknown = rejectUnknownFields(body, ["title", "projectId", "applicationId"]);
  if (unknown) return errorResponse(400, "invalid_request", unknown);

  const linkValue = (value: unknown): string | null | undefined => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value === "string") return value;
    return "invalid";
  };
  const projectId = linkValue(body.projectId);
  const applicationId = linkValue(body.applicationId);
  if (projectId === "invalid" || applicationId === "invalid") {
    return errorResponse(400, "invalid_request", "Los identificadores deben ser texto o nulo.");
  }
  if (body.title !== undefined && typeof body.title !== "string") {
    return errorResponse(400, "invalid_request", "El título debe ser texto.");
  }

  const result = await createConversation(context.access.db, {
    workspaceId: context.access.workspace.id,
    createdBy: context.access.user.id,
    title: typeof body.title === "string" ? body.title : undefined,
    projectId,
    applicationId,
  });
  if (!result.ok) return chatErrorResponse(result.error);
  return okResponse(result.data, 201);
}
