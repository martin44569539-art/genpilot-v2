import { describe, expect, it } from "vitest";
import * as config from "@genpilot/config";
import * as shared from "@genpilot/shared";
import type { AppEnvironment, Environment } from "@genpilot/types";

/**
 * Contract test across packages: each public entry exposes the names the rest
 * of the workspace relies on, and the values they return keep the shared
 * domain types.
 */
describe("workspace contracts", () => {
  it("exposes the config public API", () => {
    expect(Object.keys(config).sort()).toEqual([
      "isDevelopment",
      "isProduction",
      "loadEnv",
      "normalizeSupabaseUrl",
      "requireEnv",
    ]);
  });

  it("exposes the shared public API", () => {
    expect(typeof shared.cn).toBe("function");
    expect(typeof shared.resolveInitialTheme).toBe("function");
  });

  it("returns a value that satisfies AppEnvironment", () => {
    const env = config.loadEnv({ source: { APP_ENV: "test" } });
    const typed: AppEnvironment = env;
    const stage: Environment = typed.env;

    expect(stage).toBe("test");
    expect(typed.appUrl).toBe("http://localhost:3000");
  });

  it("passes a custom fallback URL through", () => {
    const env = config.loadEnv({
      source: { APP_ENV: "test" },
      fallbackAppUrl: "http://localhost:4000",
    });

    expect(env.appUrl).toBe("http://localhost:4000");
  });

  it("builds a class name and resolves a theme with the same package", () => {
    const className = shared.cn("card", undefined);

    expect(className).toBe("card");
    expect(shared.resolveInitialTheme("dark", false)).toBe("dark");
  });
});
