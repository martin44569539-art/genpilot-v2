import { describe, expect, it } from "vitest";
import {
  isDevelopment,
  isProduction,
  loadEnv,
  normalizeSupabaseUrl,
  requireEnv,
} from "@genpilot/config";

const productionValues = {
  APP_ENV: "production",
  NEXT_PUBLIC_APP_URL: "https://app.example.com",
  NEXT_PUBLIC_SUPABASE_URL: "https://db.example.com",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
};

describe("loadEnv", () => {
  it("uses the local URL in development", () => {
    const env = loadEnv({ source: { APP_ENV: "development" } });
    expect(env.env).toBe("development");
    expect(env.appUrl).toBe("http://localhost:3000");
  });

  it("keeps Supabase values optional in development", () => {
    const env = loadEnv({ source: {} });
    expect(env.supabaseUrl).toBeUndefined();
    expect(env.supabaseAnonKey).toBeUndefined();
  });

  it("accepts a complete production source", () => {
    const env = loadEnv({ source: productionValues });
    expect(env.env).toBe("production");
    expect(env.appUrl).toBe("https://app.example.com");
    expect(env.supabaseServiceRoleKey).toBeUndefined();
  });

  it("fails in production when the app URL is missing", () => {
    expect(() => loadEnv({ source: { APP_ENV: "production" } })).toThrow(/NEXT_PUBLIC_APP_URL/);
  });

  it("fails in production when the Supabase URL is missing", () => {
    const source = { ...productionValues, NEXT_PUBLIC_SUPABASE_URL: undefined };
    expect(() => loadEnv({ source })).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it("fails in production when the anon key is missing", () => {
    const source = { ...productionValues, NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined };
    expect(() => loadEnv({ source })).toThrow(/NEXT_PUBLIC_SUPABASE_ANON_KEY/);
  });
});

describe("requireEnv", () => {
  it("returns the value when it exists", () => {
    expect(requireEnv("TOKEN", { TOKEN: "abc" })).toBe("abc");
  });

  it("names the variable when it is missing", () => {
    expect(() => requireEnv("TOKEN", {})).toThrow("Missing required environment variable: TOKEN");
  });
});

describe("normalizeSupabaseUrl", () => {
  it("keeps a project URL as it is", () => {
    expect(normalizeSupabaseUrl("https://abc.supabase.co")).toBe("https://abc.supabase.co");
  });

  it("removes a pasted REST endpoint", () => {
    expect(normalizeSupabaseUrl("https://abc.supabase.co/rest/v1/")).toBe(
      "https://abc.supabase.co",
    );
    expect(normalizeSupabaseUrl("https://abc.supabase.co/rest/v1")).toBe("https://abc.supabase.co");
  });

  it("removes a trailing slash and surrounding spaces", () => {
    expect(normalizeSupabaseUrl("  https://abc.supabase.co/  ")).toBe("https://abc.supabase.co");
  });

  it("cleans the URL that loadEnv returns", () => {
    const source = {
      ...productionValues,
      NEXT_PUBLIC_SUPABASE_URL: "https://db.example.com/rest/v1/",
    };
    expect(loadEnv({ source }).supabaseUrl).toBe("https://db.example.com");
  });
});

describe("stage helpers", () => {
  it("detects production", () => {
    expect(isProduction({ APP_ENV: "production" })).toBe(true);
    expect(isProduction({ APP_ENV: "development" })).toBe(false);
  });

  it("treats an unknown stage as development", () => {
    expect(isDevelopment({ APP_ENV: "staging" })).toBe(true);
  });
});
