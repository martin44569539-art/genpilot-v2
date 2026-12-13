import { describe, expect, it } from "vitest";
import { cn } from "@genpilot/shared";

describe("cn", () => {
  it("joins class names with one space", () => {
    expect(cn("a", "b")).toBe("a b");
  });

  it("drops empty values", () => {
    expect(cn("a", false, undefined, null, "")).toBe("a");
  });

  it("returns an empty string when every value is empty", () => {
    expect(cn(false, null, undefined)).toBe("");
  });
});
