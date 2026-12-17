import { describe, expect, it } from "vitest";
import {
  AI_PROVIDER_IDS,
  FUNCTION_MODEL_DEFAULTS,
  createPreferencesStore,
  defaultModelFor,
  defaultModelForFunction,
  hasModel,
  modelsByFunction,
  selectModel,
  selectModelManually,
  validateModelSelection,
  type AiModelSelection,
  type AiTask,
} from "@genpilot/ai-engine";

describe("ai-engine model selector", () => {
  it("uses the manual selection first", () => {
    const selection = selectModel({
      task: "code",
      manual: { provider: "mistral", model: "codestral-latest" },
      preferences: createPreferencesStore([
        { task: "code", provider: "groq", model: "llama-3.3-70b-versatile", configured: true },
      ]),
    });

    expect(selection).toEqual({
      provider: "mistral",
      model: "codestral-latest",
      task: "code",
      configured: true,
      reason: "manual",
    });
  });

  it("uses an explicit provider and model as manual", () => {
    const selection = selectModel({
      task: "chat",
      provider: "gemini",
      model: "gemini-1.5-pro",
    });

    expect(selection.provider).toBe("gemini");
    expect(selection.model).toBe("gemini-1.5-pro");
    expect(selection.reason).toBe("manual");
    expect(selection.configured).toBe(true);
  });

  it("uses a stored preference before defaults", () => {
    const preference: AiModelSelection = {
      task: "analysis",
      provider: "gemini",
      model: "gemini-1.5-pro",
      configured: true,
    };
    const selection = selectModel({
      task: "analysis",
      preferences: createPreferencesStore([preference]),
      configuredProviders: ["openrouter"],
    });

    expect(selection.provider).toBe("gemini");
    expect(selection.model).toBe("gemini-1.5-pro");
    expect(selection.task).toBe("analysis");
    expect(selection.reason).toBe("preference");
  });

  it("uses the preferred provider and model when no manual choice exists", () => {
    const selection = selectModel({
      task: "chat",
      preferredProvider: "groq",
      preferredModel: "llama-3.1-8b-instant",
    });

    expect(selection.provider).toBe("groq");
    expect(selection.model).toBe("llama-3.1-8b-instant");
    expect(selection.reason).toBe("preferred");
    expect(selection.configured).toBe(true);
  });

  it("uses the first available configured provider and its task default", () => {
    const selection = selectModel({
      task: "code",
      configuredProviders: ["mistral", "groq"],
    });

    expect(selection.provider).toBe("mistral");
    expect(selection.model).toBe("codestral-latest");
    expect(selection.reason).toBe("default");
    expect(selection.configured).toBe(true);
  });

  it("marks a provider as not configured when it is not in configuredProviders", () => {
    const selection = selectModel({
      task: "chat",
      provider: "gemini",
      configuredProviders: ["groq"],
    });

    expect(selection.provider).toBe("gemini");
    expect(selection.model).toBe("gemini-2.0-flash");
    expect(selection.configured).toBe(false);
  });

  it("defaults to openrouter when no provider is given", () => {
    const selection = selectModel();

    expect(selection.provider).toBe("openrouter");
    expect(selection.model).toBe("openai/gpt-4o-mini");
    expect(selection.task).toBe("chat");
    expect(selection.reason).toBe("default");
    expect(selection.configured).toBe(true);
  });

  it("returns task defaults for every task and provider in the catalog", () => {
    for (const task of Object.keys(FUNCTION_MODEL_DEFAULTS) as AiTask[]) {
      for (const provider of AI_PROVIDER_IDS) {
        const model = defaultModelForFunction(task, provider);
        expect(model.length).toBeGreaterThan(0);
        expect(hasModel(provider, model)).toBe(true);
        expect(modelsByFunction(task)[provider]).toBe(model);
      }
    }
  });

  it("maps specific tasks to their configured models", () => {
    expect(defaultModelForFunction("chat", "groq")).toBe("llama-3.3-70b-versatile");
    expect(defaultModelForFunction("code", "openrouter")).toBe("anthropic/claude-3.5-sonnet");
    expect(defaultModelForFunction("classify", "groq")).toBe("llama-3.1-8b-instant");
    expect(defaultModelForFunction("reasoning", "gemini")).toBe("gemini-1.5-pro");
    expect(defaultModelForFunction("analysis", "mistral")).toBe("mistral-large-latest");
    expect(defaultModelForFunction("extract", "gemini")).toBe("gemini-1.5-flash");
    expect(defaultModelForFunction("summarize", "openrouter")).toBe(
      "meta-llama/llama-3.3-70b-instruct",
    );
  });

  it("falls back to the provider default for an unknown task", () => {
    const unknownTask = "unknown-task" as AiTask;
    const fallback = FUNCTION_MODEL_DEFAULTS.default;
    expect(modelsByFunction(unknownTask)).toBe(fallback);
    expect(defaultModelForFunction(unknownTask, "groq")).toBe(defaultModelFor("groq"));
  });

  it("creates a manual selection without checking the catalog", () => {
    const selection = selectModelManually("openrouter", "custom/model-not-listed");

    expect(selection.provider).toBe("openrouter");
    expect(selection.model).toBe("custom/model-not-listed");
    expect(selection.reason).toBe("manual");
    expect(selection.configured).toBe(true);
  });

  it("validates a model selection by provider and non-empty model", () => {
    expect(validateModelSelection("openrouter", "openai/gpt-4o-mini")).toBe(true);
    expect(validateModelSelection("groq", "llama-3.3-70b-versatile")).toBe(true);
    expect(validateModelSelection("mistral", "   ")).toBe(false);
    expect(validateModelSelection("unknown" as (typeof AI_PROVIDER_IDS)[number], "m")).toBe(false);
  });
});
