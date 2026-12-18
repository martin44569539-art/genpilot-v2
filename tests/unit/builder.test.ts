import { describe, expect, it } from "vitest";
import { deriveRequirements, generateFiles, parseBuildInstruction } from "@genpilot/builder";

describe("builder requirements", () => {
  it("derives base pages and components for a landing", () => {
    const parsed = parseBuildInstruction("Crea una landing llamada Aurora");
    const requirements = deriveRequirements(parsed);
    expect(requirements.pages.some((page) => page.route === "")).toBe(true);
    expect(requirements.components.some((component) => component.name === "Hero")).toBe(true);
  });

  it("adds login page and form when auth is requested", () => {
    const parsed = parseBuildInstruction("Crea una app con autenticación llamada Portal");
    const requirements = deriveRequirements(parsed);
    expect(requirements.pages.some((page) => page.route === "login")).toBe(true);
    expect(requirements.components.some((component) => component.name === "LoginForm")).toBe(true);
  });

  it("adds store pages and product entity", () => {
    const parsed = parseBuildInstruction("Crea una tienda llamada Shop");
    const requirements = deriveRequirements(parsed);
    expect(requirements.pages.some((page) => page.route === "items")).toBe(true);
    expect(requirements.entities).toContain("Product");
  });

  it("generates a layout, pages and components", () => {
    const parsed = parseBuildInstruction("Crea una tienda llamada Shop");
    const files = generateFiles(parsed);
    expect(files.some((file) => file.path === "app/layout.tsx")).toBe(true);
    expect(files.some((file) => file.path === "app/page.tsx")).toBe(true);
    expect(files.some((file) => file.kind === "component")).toBe(true);
    expect(files.some((file) => file.path === "lib/types.ts")).toBe(true);
  });

  it("uses relative imports for nested routes", () => {
    const parsed = parseBuildInstruction("Crea una app con autenticación llamada Portal");
    const files = generateFiles(parsed);
    const loginPage = files.find((file) => file.path === "app/login/page.tsx");
    expect(loginPage).toBeDefined();
    expect(loginPage?.content).toContain("../../components/");
  });
});
