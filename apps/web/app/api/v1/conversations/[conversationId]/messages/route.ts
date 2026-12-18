import { isChatMode, runChatTurn, type ChatMode, type ChatTurnEvent } from "@genpilot/chat";
import { AI_PROVIDER_IDS, type AiProviderId } from "@genpilot/ai-engine";
import { errorResponse } from "@/lib/api/guard";
import { openChatApi, readJsonBody, rejectUnknownFields } from "@/lib/chat";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ conversationId: string }> };

function parseProvider(value: unknown): AiProviderId | undefined | "invalid" {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value === "string" && (AI_PROVIDER_IDS as readonly string[]).includes(value)) {
    return value as AiProviderId;
  }
  return "invalid";
}

function parseMode(value: unknown): ChatMode | undefined | "invalid" {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value === "string" && isChatMode(value)) return value;
  return "invalid";
}

/**
 * Sends a message and streams the assistant answer as Server-Sent Events.
 * Uses only standard web APIs: Request, Response, ReadableStream and
 * AbortController. The client cancels by aborting the fetch.
 */
export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const access = await openChatApi(true);
  if (!access.ok) return access.response;
  const { conversationId } = await context.params;

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;
  const unknown = rejectUnknownFields(body, [
    "content",
    "requestId",
    "mode",
    "provider",
    "model",
    "retryMessageId",
    "attachments",
  ]);
  if (unknown) return errorResponse(400, "invalid_request", unknown);

  const retryMessageId =
    typeof body.retryMessageId === "string" && body.retryMessageId.trim().length > 0
      ? body.retryMessageId.trim()
      : undefined;
  const content = typeof body.content === "string" ? body.content : "";
  const requestId = typeof body.requestId === "string" ? body.requestId : "";
  if (!retryMessageId && (content.trim().length === 0 || requestId.trim().length === 0)) {
    return errorResponse(
      400,
      "invalid_request",
      "Falta el mensaje o su identificador de solicitud.",
    );
  }

  const rawAttachments = Array.isArray(body.attachments) ? body.attachments : [];
  const attachments = rawAttachments
    .map((item) => {
      const record =
        typeof item === "object" && item !== null && !Array.isArray(item)
          ? (item as Record<string, unknown>)
          : null;
      if (!record) return null;
      const name = typeof record.name === "string" ? record.name : "";
      if (!name) return null;
      const kind: "document" | "image" | "audio" =
        record.kind === "image" ? "image" : record.kind === "audio" ? "audio" : "document";
      return {
        kind,
        name,
        mimeType: typeof record.mimeType === "string" ? record.mimeType : undefined,
        text: typeof record.text === "string" ? record.text : undefined,
        storagePath: typeof record.storagePath === "string" ? record.storagePath : undefined,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const mode = parseMode(body.mode);
  const provider = parseProvider(body.provider);
  if (mode === "invalid") {
    return errorResponse(400, "invalid_request", "Modo de chat no válido.");
  }
  if (provider === "invalid") {
    return errorResponse(400, "invalid_request", "Proveedor no válido.");
  }
  if (body.model !== undefined && typeof body.model !== "string") {
    return errorResponse(400, "invalid_request", "El modelo debe ser texto.");
  }

  const encoder = new TextEncoder();
  const abort = new AbortController();
  const onRequestAbort = () => abort.abort();
  request.signal.addEventListener("abort", onRequestAbort, { once: true });

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          // The client already closed the stream.
        }
      };

      const onEvent = (turnEvent: ChatTurnEvent) => {
        switch (turnEvent.type) {
          case "user-message":
            send("user-message", turnEvent.message);
            break;
          case "assistant-start":
            send("assistant-start", turnEvent.message);
            break;
          case "delta":
            send("delta", { text: turnEvent.text });
            break;
          case "done":
            send("done", {
              message: turnEvent.message,
              conversation: turnEvent.conversation,
            });
            break;
          case "error":
            send("error", {
              error: turnEvent.error,
              assistantMessage: turnEvent.assistantMessage,
              conversation: turnEvent.conversation,
            });
            break;
        }
      };

      void (async () => {
        try {
          const result = await runChatTurn({
            client: access.access.db,
            conversationId,
            workspaceId: access.access.workspace.id,
            userId: access.access.user.id,
            content,
            requestId,
            mode: mode ?? undefined,
            provider: provider ?? undefined,
            model: typeof body.model === "string" ? body.model : undefined,
            retryMessageId,
            attachments,
            signal: abort.signal,
            onEvent,
          });
          if (!result.ok) {
            send("error", { error: result.error, assistantMessage: null, conversation: null });
          }
        } catch {
          send("error", {
            error: { code: "unknown", message: "No se pudo completar la respuesta." },
            assistantMessage: null,
            conversation: null,
          });
        } finally {
          request.signal.removeEventListener("abort", onRequestAbort);
          try {
            controller.close();
          } catch {
            // Already closed by cancellation.
          }
        }
      })();
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
