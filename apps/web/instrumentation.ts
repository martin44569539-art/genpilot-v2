import { assertSafeEnvironment } from "@genpilot/security";
import { readOperatorAllowlist, readAppUrl } from "@/lib/auth";

/**
 * Startup guard. It fails the server before it serves a request when a secret
 * could reach the browser, and when production has no operator account.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME && process.env.NEXT_RUNTIME !== "nodejs") return;

  assertSafeEnvironment(Object.keys(process.env));

  if (process.env.APP_ENV !== "production") return;

  const missing: string[] = [];
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (readOperatorAllowlist().length === 0) missing.push("OPERATOR_EMAILS");
  if (!readAppUrl()) missing.push("NEXT_PUBLIC_APP_URL");

  if (missing.length > 0) {
    throw new Error(`Production settings are missing: ${missing.join(", ")}`);
  }
}
