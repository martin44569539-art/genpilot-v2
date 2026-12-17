import { describe, expect, it } from "vitest";
import {
  AI_PROVIDER_IDS,
  FUNCTION_MODEL_DEFAULTS,
  createPreferencesStore,
  defaultModelFor,
  defaultModelForFunction,
  hasModel,
  selectModel,
  selectModelManually,
  validateModelSelection,
  type AiModelSelection,
  type AiTask,
} from "@genpilot/ai-engine";

describe("ai-engine model selector", () => {
  it("uses the manual selection first", () => {
    const manual = selectModel({
      task: "code",
      manual: { provider: "mistral", model: "codestral-latest" },
      preferences: createPreferencesStore([
        { task: "code", provider: "groq", model: "llama-3.3-70b-versatile", configured: true },
      ]),
    });

    expect(manual).toEqual({
      provider: "mistral",
      model: "codestral-latest",
      task: "code",
      configured: true,
      reason: "manual",
    });

    const explicit = selectModel({
      task: "chat",
      provider: "gemini",
      model: "gemini-1.5-pro",
    });

    expect(explicit.provider).toBe("gemini");
    expect(explicit.model).toBe("gemini-1.5-pro");
    expect(explicit.reason).toBe("manual");
    expect(explicit.configured).toBe(true);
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
    expect(selection.configured).toBe(false);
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

  it("returns catalog models for every task and provider", () => {
    for (const task of Object.keys(FUNCTION_MODEL_DEFAULTS) as AiTask[]) {
      for (const provider of AI_PROVIDER_IDS) {
        const model = defaultModelForFunction(task, provider);
        expect(hasModel(provider, model)).toBe(true);
        expect(FUNCTION_MODEL_DEFAULTS[task][provider]).toBe(model);
      }
    }
  });

  it("falls back to the provider default for an unknown task", () => {
    const unknownTask = "unknown-task" as AiTask;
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
    expect(validateModelSelection("mistral", "   ")).toBe(false);
    expect(validateModelSelection("unknown" as (typeof AI_PROVIDER_IDS)[number], "m")).toBe(false);
  });
});
