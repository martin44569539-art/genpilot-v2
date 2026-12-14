import type { AuthIssue } from "../validation/input";

export type AuthUser = { id: string; email: string };

export type AuthFailureCode =
  | "invalid_input"
  | "invalid_credentials"
  | "email_not_confirmed"
  | "not_operator"
  | "rate_limited"
  | "weak_password"
  | "no_session"
  | "not_configured"
  | "unknown";

export type AuthFailure = {
  ok: false;
  code: AuthFailureCode;
  issues: readonly AuthIssue[];
};

export type AuthSuccess<T> = { ok: true; value: T };

export type AuthResult<T> = AuthSuccess<T> | AuthFailure;

/**
 * The port the app implements with Supabase Auth. The security package never
 * imports a provider, so its rules run the same in a test, in the app and in a
 * worker.
 */
export type AuthGateway = {
  signInWithPassword(input: { email: string; password: string }): Promise<AuthResult<AuthUser>>;
  signOut(): Promise<AuthResult<null>>;
  requestPasswordReset(input: { email: string; redirectTo: string }): Promise<AuthResult<null>>;
  updatePassword(input: { password: string }): Promise<AuthResult<null>>;
};

export function authSuccess<T>(value: T): AuthSuccess<T> {
  return { ok: true, value };
}

export function authFailure(code: AuthFailureCode, issues: readonly AuthIssue[] = []): AuthFailure {
  return { ok: false, code, issues };
}
