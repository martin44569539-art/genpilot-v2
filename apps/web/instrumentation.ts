import { assertSafeEnvironment, checkServiceRoleKey } from "@genpilot/security";
import { readOperatorAllowlist, readAppUrl } from "@/lib/auth";

/**
 * Startup guard. It fails the server before it serves a request when a secret
 * could reach the browser, and when production has no operator account.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME && process.env.NEXT_RUNTIME !== "nodejs") return;

  assertSafeEnvironment(Object.keys(process.env));

  // Phase 5 does not use the service-role key yet. A wrong value must fail
  // here, not in the first database call of a later phase.
  const serviceRoleProblem = checkServiceRoleKey(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (serviceRoleProblem && serviceRoleProblem !== "missing") {
    const message = `SUPABASE_SERVICE_ROLE_KEY is not usable (${serviceRoleProblem}).`;
    if (process.env.APP_ENV === "production") throw new Error(message);
    console.warn(`${message} Phase 5 does not read it. Replace it before the data phase.`);
  }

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
