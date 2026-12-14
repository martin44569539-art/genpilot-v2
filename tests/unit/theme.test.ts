import { describe, expect, it } from "vitest";
import { isThemeName, resolveInitialTheme } from "@genpilot/shared";

describe("isThemeName", () => {
  it("accepts the two themes", () => {
    expect(isThemeName("light")).toBe(true);
    expect(isThemeName("dark")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isThemeName("blue")).toBe(false);
    expect(isThemeName(null)).toBe(false);
  });
});

describe("resolveInitialTheme", () => {
  it("uses the stored theme first", () => {
    expect(resolveInitialTheme("dark", false)).toBe("dark");
    expect(resolveInitialTheme("light", true)).toBe("light");
  });

  it("follows the system when nothing is stored", () => {
    expect(resolveInitialTheme(null, true)).toBe("dark");
    expect(resolveInitialTheme(null, false)).toBe("light");
  });

  it("ignores a stored value that is not a theme", () => {
    expect(resolveInitialTheme("sepia", true)).toBe("dark");
  });
});
