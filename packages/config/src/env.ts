import type { AppEnvironment, Environment } from "@genpilot/types";

export type LoadEnvOptions = {
  source?: Record<string, string | undefined>;
  fallbackAppUrl?: string;
};

function readEnv(): Record<string, string | undefined> {
  return typeof process === "undefined" ? {} : { ...process.env };
}

function parseEnvironment(value: string | undefined): Environment {
  if (value === "production" || value === "test") return value;
  return "development";
}

/**
 * Returns a project URL without a path or a trailing slash. The Supabase
 * dashboard shows the REST endpoint (`https://<project>.supabase.co/rest/v1/`)
 * next to the project URL, so a copy can carry that path. The client adds its
 * own paths, and a path here breaks every call.
 */
export function normalizeSupabaseUrl(value: string): string {
  return value
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/rest\/v1$/, "")
    .replace(/\/+$/, "");
}

/**
 * Validates environment values per stage.
 * Development accepts empty Supabase values; production does not.
 */
export function loadEnv(options: LoadEnvOptions = {}): AppEnvironment {
  const source = options.source ?? readEnv();
  const env = parseEnvironment(source.APP_ENV ?? source.NODE_ENV);
  const isProd = env === "production";

  const appUrl =
    source.NEXT_PUBLIC_APP_URL ?? options.fallbackAppUrl ?? (isProd ? "" : "http://localhost:3000");

  const supabaseUrl = source.NEXT_PUBLIC_SUPABASE_URL
    ? normalizeSupabaseUrl(source.NEXT_PUBLIC_SUPABASE_URL)
    : undefined;
  const supabaseAnonKey = source.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const supabaseServiceRoleKey = source.SUPABASE_SERVICE_ROLE_KEY;

  if (isProd) {
    if (!appUrl) throw new Error("NEXT_PUBLIC_APP_URL is required in production.");
    if (!supabaseUrl) throw new Error("NEXT_PUBLIC_SUPABASE_URL is required in production.");
    if (!supabaseAnonKey)
      throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY is required in production.");
  }

  return { env, appUrl, supabaseUrl, supabaseAnonKey, supabaseServiceRoleKey };
}

/** Returns a required variable or throws with the variable name. */
export function requireEnv(
  name: string,
  source: Record<string, string | undefined> = readEnv(),
): string {
  const value = source[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export function isProduction(source: Record<string, string | undefined> = readEnv()): boolean {
  return parseEnvironment(source.APP_ENV ?? source.NODE_ENV) === "production";
}

export function isDevelopment(source: Record<string, string | undefined> = readEnv()): boolean {
  return parseEnvironment(source.APP_ENV ?? source.NODE_ENV) === "development";
}
