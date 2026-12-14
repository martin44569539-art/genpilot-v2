import {
  createAuditRecorder,
  createAuthenticationService,
  DEFAULT_ROLE,
  isOperatorEmail,
  parseOperatorAllowlist,
  type AuditRecorder,
  type AuthenticationService,
  type SessionUser,
} from "@genpilot/security";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  createSupabaseAuthGateway,
  createUnavailableAuthGateway,
} from "@/lib/supabase/auth-gateway";

export function readOperatorAllowlist(): string[] {
  return parseOperatorAllowlist(process.env.OPERATOR_EMAILS);
}

export function readAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
}

export function readResetRedirectTo(): string {
  return `${readAppUrl()}/auth/callback?next=/restablecer`;
}

/** Audit events go to the server log with the address masked. */
export function createServerAuditRecorder(): AuditRecorder {
  return createAuditRecorder({
    write(event) {
      console.info(`[audit] ${JSON.stringify(event)}`);
    },
  });
}

export async function createRequestAuthenticationService(): Promise<AuthenticationService> {
  const supabase = await createSupabaseServerClient();
  return createAuthenticationService({
    gateway: supabase ? createSupabaseAuthGateway(supabase) : createUnavailableAuthGateway(),
    operatorEmails: readOperatorAllowlist(),
    resetRedirectTo: readResetRedirectTo(),
    audit: createServerAuditRecorder(),
  });
}

/**
 * The session as the server knows it. It returns null for a missing session and
 * for a signed-in account that is not on the operator allowlist.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const email = data.user.email ?? "";
  if (!isOperatorEmail(email, readOperatorAllowlist())) return null;

  return { id: data.user.id, email, role: DEFAULT_ROLE };
}

/** Pages use this. A missing session sends the browser to the login form. */
export async function requireSessionUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}
