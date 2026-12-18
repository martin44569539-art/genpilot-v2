import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AI_API_KEY_ENV_NAMES,
  createOpenRouterProvider,
  type AiStreamEvent,
} from "@genpilot/ai-engine";

function sseResponse(lines: readonly string[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const line of lines) controller.enqueue(encoder.encode(line));
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { "Content-Type": "text/event-stream" },
  });
}

async function collect(events: AsyncIterable<AiStreamEvent>): Promise<AiStreamEvent[]> {
  const result: AiStreamEvent[] = [];
  for await (const event of events) result.push(event);
  return result;
}

describe("ai-engine streaming", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("streams text deltas and returns the final completion", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        sseResponse([
          'data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n',
          'data: {"choices":[{"delta":{"content":"lo"}}]}\n\n',
          'data: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":3,"completion_tokens":2,"total_tokens":5}}\n\n',
          "data: [DONE]\n\n",
        ]),
      );
    vi.stubGlobal("fetch", fetchMock);

    const provider = createOpenRouterProvider("test-key");
    const events = await collect(provider.stream({ messages: [{ role: "user", content: "hi" }] }));
    const deltas = events.filter((event) => event.type === "delta").map((event) => event.text);
    expect(deltas).toEqual(["Hel", "lo"]);

    const done = events.find((event) => event.type === "done");
    expect(done).toBeDefined();
    if (done && done.type === "done") {
      expect(done.completion.content).toBe("Hello");
      expect(done.completion.model).toBe("openai/gpt-4o-mini");
      expect(done.completion.usage.totalTokens).toBe(5);
      expect(done.completion.finishReason).toBe("stop");
    }

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as { stream: boolean; model: string };
    expect(body.stream).toBe(true);
  });

  it("yields a typed error for an unconfigured provider without fetching", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    for (const name of AI_API_KEY_ENV_NAMES.openrouter) vi.stubEnv(name, "");

    const provider = createOpenRouterProvider();
    const events = await collect(provider.stream({ messages: [{ role: "user", content: "hi" }] }));
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: "error", error: { code: "unconfigured" } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("yields a typed error for an unauthorized response", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ error: { message: "bad key" } }), { status: 401 }),
        ),
    );

    const provider = createOpenRouterProvider("test-key");
    const events = await collect(provider.stream({ messages: [{ role: "user", content: "hi" }] }));
    const errorEvent = events.find((event) => event.type === "error");
    expect(errorEvent).toBeDefined();
    if (errorEvent && errorEvent.type === "error") {
      expect(errorEvent.error.code).toBe("unauthorized");
      expect(errorEvent.error.provider).toBe("openrouter");
    }
  });

  it("reports an aborted stream as aborted", async () => {
    const abort = new AbortController();
    abort.abort();
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) => {
        if (init?.signal?.aborted) {
          return Promise.reject(new DOMException("The operation was aborted.", "AbortError"));
        }
        return new Promise<Response>(() => undefined);
      }),
    );

    const provider = createOpenRouterProvider("test-key");
    const events = await collect(
      provider.stream({ messages: [{ role: "user", content: "hi" }], signal: abort.signal }),
    );
    const errorEvent = events.find((event) => event.type === "error");
    expect(errorEvent).toBeDefined();
    if (errorEvent && errorEvent.type === "error") {
      expect(errorEvent.error.code).toBe("aborted");
      expect(errorEvent.error.retryable).toBe(false);
    }
  });
});
