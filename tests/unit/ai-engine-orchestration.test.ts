import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AiProviderRegistry,
  AiUsageLogger,
  createOpenRouterProvider,
  createPreferencesStore,
  orchestrate,
  runAiCompletion,
  runAiTask,
} from "@genpilot/ai-engine";

function okResponse(content = "hello"): Response {
  return new Response(
    JSON.stringify({
      choices: [{ message: { content }, finish_reason: "stop" }],
      usage: { prompt_tokens: 3, completion_tokens: 2, total_tokens: 5 },
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

function sentBody(fetchMock: ReturnType<typeof vi.fn>): {
  model: string;
  messages: Array<{ role: string; content: string }>;
} {
  const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  return JSON.parse(String(init.body)) as {
    model: string;
    messages: Array<{ role: string; content: string }>;
  };
}

describe("ai-engine orchestration", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("uses the default selection and records usage", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse());
    vi.stubGlobal("fetch", fetchMock);

    const registry = new AiProviderRegistry([createOpenRouterProvider("test-key")]);
    const usageLogger = new AiUsageLogger();
    const result = await runAiTask({
      prompt: "hi",
      registry,
      usageLogger,
    });

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.content).toBe("hello");
    expect(result.selection.provider).toBe("openrouter");
    expect(result.selection.model).toBe("openai/gpt-4o-mini");
    expect(result.selection.reason).toBe("default");
    expect(result.usageRecordId).toBeDefined();
    expect(usageLogger.size()).toBe(1);

    const record = usageLogger.list()[0];
    expect(record?.provider).toBe("openrouter");
    expect(record?.task).toBe("chat");
    expect(record?.success).toBe(true);
    expect(record?.response?.usage.totalTokens).toBe(5);

    const body = sentBody(fetchMock);
    expect(body.model).toBe("openai/gpt-4o-mini");
    expect(body.messages).toEqual([{ role: "user", content: "hi" }]);
  });

  it("uses manual provider and model over defaults", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse());
    vi.stubGlobal("fetch", fetchMock);

    const registry = new AiProviderRegistry([
      createOpenRouterProvider("test-key"),
      createOpenRouterProvider("other-key"),
    ]);
    const result = await runAiTask({
      prompt: "hi",
      task: "code",
      manual: { provider: "openrouter", model: "anthropic/claude-3.5-sonnet" },
      registry,
    });

    expect(result.ok).toBe(true);
    expect(result.selection.reason).toBe("manual");
    expect(result.selection.model).toBe("anthropic/claude-3.5-sonnet");
    expect(sentBody(fetchMock).model).toBe("anthropic/claude-3.5-sonnet");
  });

  it("uses a stored preference for the task", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse());
    vi.stubGlobal("fetch", fetchMock);

    const preferences = createPreferencesStore([
      {
        task: "summarize",
        provider: "openrouter",
        model: "meta-llama/llama-3.3-70b-instruct",
        configured: true,
      },
    ]);
    const registry = new AiProviderRegistry([createOpenRouterProvider("test-key")]);
    const result = await runAiTask({
      prompt: "summary",
      task: "summarize",
      preferences,
      registry,
    });

    expect(result.ok).toBe(true);
    expect(result.selection.provider).toBe("openrouter");
    expect(result.selection.model).toBe("meta-llama/llama-3.3-70b-instruct");
    expect(result.selection.reason).toBe("preference");
    expect(sentBody(fetchMock).model).toBe("meta-llama/llama-3.3-70b-instruct");
  });

  it("renders a prompt template with variables and system message", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse());
    vi.stubGlobal("fetch", fetchMock);

    const registry = new AiProviderRegistry([createOpenRouterProvider("test-key")]);
    const result = await runAiTask({
      templateId: "code.review",
      variables: { code: "const x = 1;" },
      registry,
    });

    expect(result.ok).toBe(true);
    const body = sentBody(fetchMock);
    expect(body.messages).toHaveLength(2);
    expect(body.messages[0]).toEqual({
      role: "system",
      content: "You are a senior software engineer. Review the code carefully.",
    });
    expect(body.messages[1]).toEqual({
      role: "user",
      content: "Review this code:\n\nconst x = 1;",
    });
  });

  it("passes explicit messages without adding a system message", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse());
    vi.stubGlobal("fetch", fetchMock);

    const registry = new AiProviderRegistry([createOpenRouterProvider("test-key")]);
    const messages = [
      { role: "system" as const, content: "be brief" },
      { role: "user" as const, content: "hi" },
    ];
    const result = await runAiTask({ messages, templateId: "chat.default", registry });

    expect(result.ok).toBe(true);
    expect(sentBody(fetchMock).messages).toEqual(messages);
  });

  it("returns not_found when the selected provider is not registered", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const registry = new AiProviderRegistry([createOpenRouterProvider("test-key")]);
    const result = await runAiTask({
      prompt: "hi",
      provider: "mistral",
      model: "mistral-small-latest",
      registry,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("not_found");
      expect(result.error.provider).toBe("mistral");
      expect(result.error.retryable).toBe(false);
    }
    expect(result.selection.provider).toBe("mistral");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("propagates a provider error and records the failed task", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ error: { message: "bad key" } }), { status: 401 }),
        ),
    );

    const usageLogger = new AiUsageLogger();
    const registry = new AiProviderRegistry([createOpenRouterProvider("test-key")]);
    const result = await runAiTask({ prompt: "hi", registry, usageLogger });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("unauthorized");
      expect(result.error.retryable).toBe(false);
    }
    expect(usageLogger.size()).toBe(1);
    const record = usageLogger.list()[0];
    expect(record?.success).toBe(false);
    expect(record?.error?.code).toBe("unauthorized");
  });

  it("returns unconfigured when no provider is configured", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    for (const name of [
      "OPENROUTER_API_KEY",
      "AI_OPENROUTER_API_KEY",
      "GROQ_API_KEY",
      "AI_GROQ_API_KEY",
      "GEMINI_API_KEY",
      "GOOGLE_API_KEY",
      "GOOGLE_GENAI_API_KEY",
      "AI_GEMINI_API_KEY",
      "MISTRAL_API_KEY",
      "AI_MISTRAL_API_KEY",
    ]) {
      vi.stubEnv(name, "");
    }

    const registry = new AiProviderRegistry();
    const result = await runAiTask({ prompt: "hi", registry });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("unconfigured");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("exposes orchestrate and runAiCompletion aliases", () => {
    expect(orchestrate).toBe(runAiTask);
    expect(runAiCompletion).toBe(runAiTask);
  });
});
