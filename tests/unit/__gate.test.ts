import { expect, it } from "vitest";
import { cn } from "@genpilot/shared";

it("wrong expectation on purpose", () => {
  expect(cn("a")).toBe("a b");
});
