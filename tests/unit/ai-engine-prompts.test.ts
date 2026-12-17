import { describe, expect, it } from "vitest";
import {
  PROMPT_TEMPLATES,
  getPrompt,
  renderPrompt,
  renderPromptTemplate,
  type PromptTemplate,
} from "@genpilot/ai-engine";

describe("ai-engine prompts", () => {
  it("lists prompt templates with unique ids", () => {
    expect(PROMPT_TEMPLATES.length).toBeGreaterThan(0);
    const ids = PROMPT_TEMPLATES.map((template) => template.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("declares the same variables as the template placeholders", () => {
    for (const template of PROMPT_TEMPLATES) {
      const placeholders = [...template.template.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)]
        .map((match) => match[1] ?? "")
        .sort();
      expect([...(template.variables ?? [])].sort()).toEqual(placeholders);
    }
  });

  it("finds a prompt template by id", () => {
    const prompt = getPrompt("code.review");
    expect(prompt).toBeDefined();
    expect(prompt?.name).toBe("Code review");
    expect(prompt?.system).toContain("senior software engineer");
    expect(getPrompt("does.not.exist")).toBeUndefined();
  });

  it("renders variables in a string template", () => {
    expect(renderPrompt("Hello {{name}}", { name: "GenPilot" })).toBe("Hello GenPilot");
  });

  it("renders repeated and spaced placeholders", () => {
    expect(renderPrompt("{{ name }} and {{name}}", { name: "Ana" })).toBe("Ana and Ana");
  });

  it("renders numbers and booleans", () => {
    expect(renderPrompt("count={{count}} flag={{flag}}", { count: 3, flag: true })).toBe(
      "count=3 flag=true",
    );
  });

  it("replaces a missing variable with an empty string", () => {
    expect(renderPrompt("Hello {{name}}!", {})).toBe("Hello !");
  });

  it("renders a template object and ignores non-placeholder braces", () => {
    const template: PromptTemplate = {
      id: "test",
      name: "Test",
      template: "Use {{topic}} with {braces} and {{topic}}.",
    };
    expect(renderPrompt(template, { topic: "AI" })).toBe("Use AI with {braces} and AI.");
  });

  it("renders a prompt template by id", () => {
    expect(renderPromptTemplate("summarize.default", { text: "Long text." })).toBe(
      "Summarize the following text:\n\nLong text.",
    );
    expect(renderPromptTemplate("chat.default", { input: "Hola" })).toBe("Hola");
    expect(renderPromptTemplate("missing.id", { input: "Hola" })).toBeUndefined();
  });
});
