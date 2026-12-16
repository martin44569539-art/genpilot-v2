import { describe, expect, it } from "vitest";
import { checkFileName, checkName, checkSlug, isUuid, slugify } from "@genpilot/shared";

describe("data page validation", () => {
  it("recognises a workspace id", () => {
    expect(isUuid("33333333-3333-4333-8333-333333333333")).toBe(true);
    expect(isUuid("not-a-uuid")).toBe(false);
    expect(isUuid("")).toBe(false);
  });

  it("turns a name into a lowercase slug", () => {
    expect(slugify("Landing del Estudio")).toBe("landing-del-estudio");
    expect(slugify("  Diseño/Aplicación  ")).toBe("diseno-aplicacion");
    expect(slugify("!!!")).toBe("");
    expect(slugify("a".repeat(60))).toHaveLength(48);
  });

  it("checks the project name length", () => {
    expect(checkName("Web")).toBeNull();
    expect(checkName("   ")).toMatchObject({ field: "name" });
    expect(checkName("x")).toMatchObject({ field: "name" });
    expect(checkName("x".repeat(81))).toMatchObject({ field: "name" });
    expect(checkName("x", "title")).toMatchObject({ field: "title" });
  });

  it("checks the slug shape", () => {
    expect(checkSlug("landing-estudio")).toBeNull();
    expect(checkSlug("Landing")).toMatchObject({ field: "slug" });
    expect(checkSlug("a")).toMatchObject({ field: "slug" });
    expect(checkSlug("-web")).toMatchObject({ field: "slug" });
  });

  it("checks the library file name", () => {
    expect(checkFileName("nota.txt")).toBeNull();
    expect(checkFileName("captura-final_1.png")).toBeNull();
    expect(checkFileName("")).toMatchObject({ field: "file" });
    expect(checkFileName("a/b.txt")).toMatchObject({ field: "file" });
    expect(checkFileName("..nota.txt")).toMatchObject({ field: "file" });
    expect(checkFileName("nota con espacio.txt")).toMatchObject({ field: "file" });
  });
});
