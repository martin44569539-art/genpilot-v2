import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AI_API_KEY_ENV_NAMES,
  AiUsageLogger,
  createGeminiProvider,
  createGroqProvider,
  createMistralProvider,
  createOpenRouterProvider,
  createProviderRegistry,
  listModels,
  renderPrompt,
  selectModel,
  type AiProvider,
  type AiProviderId,
} from "@genpilot/ai-engine";

function okResponse(): Response {
  return new Response(
    JSON.stringify({
      choices: [{ message: { content: "hello" }, finish_reason: "stop" }],
      usage: { prompt_tokens: 3, completion_tokens: 2, total_tokens: 5 },
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

function hangingFetch() {
  return vi.fn(
    (_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("The operation was aborted.", "AbortError"));
        });
      }),
  );
}

function unauthorizedFetch() {
  return vi
    .fn()
    .mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "bad key" } }), { status: 401 }),
    );
}

const PROVIDER_CASES: ReadonlyArray<{
  id: AiProviderId;
  name: string;
  create: (input?: string) => AiProvider;
  createWithLogger: (apiKey: string, logger: AiUsageLogger) => AiProvider;
  expectedBaseUrl: string;
  expectedDefaultModel: string;
}> = [
  {
    id: "openrouter",
    name: "OpenRouter",
    create: (input) => createOpenRouterProvider(input),
    createWithLogger: (apiKey, logger) =>
      createOpenRouterProvider({ apiKey }, { usageLogger: logger }),
    expectedBaseUrl: "https://openrouter.ai/api/v1",
    expectedDefaultModel: "openai/gpt-4o-mini",
  },
  {
    id: "groq",
    name: "Groq",
    create: (input) => createGroqProvider(input),
    createWithLogger: (apiKey, logger) => createGroqProvider({ apiKey }, { usageLogger: logger }),
    expectedBaseUrl: "https://api.groq.com/openai/v1",
    expectedDefaultModel: "llama-3.3-70b-versatile",
  },
  {
    id: "gemini",
    name: "Gemini",
    create: (input) => createGeminiProvider(input),
    createWithLogger: (apiKey, logger) => createGeminiProvider({ apiKey }, { usageLogger: logger }),
    expectedBaseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    expectedDefaultModel: "gemini-2.0-flash",
  },
  {
    id: "mistral",
    name: "Mistral",
    create: (input) => createMistralProvider(input),
    createWithLogger: (apiKey, logger) =>
      createMistralProvider({ apiKey }, { usageLogger: logger }),
    expectedBaseUrl: "https://api.mistral.ai/v1",
    expectedDefaultModel: "mistral-small-latest",
  },
];

describe("ai-engine", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  describe.each(PROVIDER_CASES)("$name provider", (providerCase) => {
    it("marks a provider without an API key as unconfigured", () => {
      for (const envName of AI_API_KEY_ENV_NAMES[providerCase.id]) {
        vi.stubEnv(envName, "");
      }
      const provider = providerCase.create();
      expect(provider.isConfigured()).toBe(false);
      expect(provider.status()).toBe("unconfigured");
    });

    it("does not call fetch for an unconfigured provider", async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      for (const envName of AI_API_KEY_ENV_NAMES[providerCase.id]) {
        vi.stubEnv(envName, "");
      }

      const provider = providerCase.create();
      const result = await provider.complete({
        messages: [{ role: "user", content: "hi" }],
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe("unconfigured");
        expect(result.error.retryable).toBe(false);
      }
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("completes a request, sends auth and records usage", async () => {
      const fetchMock = vi.fn().mockResolvedValue(okResponse());
      vi.stubGlobal("fetch", fetchMock);

      const provider = providerCase.create("test-key");
      const result = await provider.complete({
        messages: [{ role: "user", content: "hi" }],
        maxTokens: 10,
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.provider).toBe(providerCase.id);
        expect(result.data.model).toBe(providerCase.expectedDefaultModel);
        expect(result.data.content).toBe("hello");
        expect(result.data.usage.totalTokens).toBe(5);
      }
      expect(fetchMock).toHaveBeenCalledOnce();

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(`${providerCase.expectedBaseUrl}/chat/completions`);
      expect(init.method).toBe("POST");
      expect(init.headers).toMatchObject({ Authorization: "Bearer test-key" });
      const body = JSON.parse(String(init.body)) as {
        model: string;
        max_tokens: number;
        messages: Array<{ role: string; content: string }>;
      };
      expect(body.model).toBe(providerCase.expectedDefaultModel);
      expect(body.max_tokens).toBe(10);
      expect(body.messages).toEqual([{ role: "user", content: "hi" }]);
    });

    it("records usage in the logger for a successful request", async () => {
      const fetchMock = vi.fn().mockResolvedValue(okResponse());
      vi.stubGlobal("fetch", fetchMock);

      const logger = new AiUsageLogger();
      const provider = providerCase.createWithLogger("test-key", logger);
      const result = await provider.complete({
        messages: [{ role: "user", content: "hi" }],
      });

      expect(result.ok).toBe(true);
      expect(logger.size()).toBe(1);
      const [record] = logger.list();
      expect(record?.provider).toBe(providerCase.id);
      expect(record?.success).toBe(true);
    });

    it("returns a typed error for an unauthorized response", async () => {
      vi.stubGlobal("fetch", unauthorizedFetch());

      const provider = providerCase.create("test-key");
      const result = await provider.complete({
        messages: [{ role: "user", content: "hi" }],
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe("unauthorized");
        expect(result.error.provider).toBe(providerCase.id);
        expect(result.error.retryable).toBe(false);
        expect(result.error.status).toBe(401);
      }
    });

    it("returns a typed timeout error when the request exceeds the limit", async () => {
      vi.stubGlobal("fetch", hangingFetch());

      const provider = providerCase.create("test-key");
      const result = await provider.complete({
        messages: [{ role: "user", content: "hi" }],
        timeoutMs: 10,
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe("timeout");
        expect(result.error.provider).toBe(providerCase.id);
        expect(result.error.retryable).toBe(true);
      }
    });

    it("returns an output_limit error when maxTokens exceeds the model limit", async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);

      const provider = providerCase.create("test-key");
      const [firstModel] = provider.listModels();
      expect(firstModel).toBeDefined();
      const tooManyTokens = (firstModel?.maxOutputTokens ?? 8192) + 1;
      const result = await provider.complete({
        messages: [{ role: "user", content: "hi" }],
        maxTokens: tooManyTokens,
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe("output_limit");
        expect(result.error.provider).toBe(providerCase.id);
        expect(result.error.retryable).toBe(false);
      }
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  it("sends OpenRouter attribution headers", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse());
    vi.stubGlobal("fetch", fetchMock);

    const provider = createOpenRouterProvider({
      apiKey: "test-key",
      siteUrl: "https://example.test",
      appTitle: "Test App",
    });
    const result = await provider.complete({
      messages: [{ role: "user", content: "hi" }],
    });

    expect(result.ok).toBe(true);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.headers).toMatchObject({
      "HTTP-Referer": "https://example.test",
      "X-Title": "Test App",
    });
  });

  it("reports provider status through the registry", () => {
    const registry = createProviderRegistry({ groq: "test-key" });
    expect(registry.configured().map((provider) => provider.id)).toContain("groq");
    expect(registry.unconfigured().length).toBeGreaterThan(0);
    expect(registry.status().groq).toBe("configured");
  });

  it("lists models and selects by function", () => {
    expect(listModels("groq").length).toBeGreaterThan(0);
    const selection = selectModel({ task: "code", configuredProviders: ["groq"] });
    expect(selection.provider).toBe("groq");
    expect(selection.model.length).toBeGreaterThan(0);
  });

  it("renders prompt variables", () => {
    expect(renderPrompt("Hello {{name}}", { name: "GenPilot" })).toBe("Hello GenPilot");
  });
});
