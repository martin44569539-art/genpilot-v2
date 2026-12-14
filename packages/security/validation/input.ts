/**
 * Validation for authentication input. It runs at the edge, before any
 * provider call. The messages stay in the app: this module returns codes only.
 */

export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

export type AuthField = "email" | "password" | "confirmPassword";

export type AuthIssueCode =
  | "required"
  | "invalid_email"
  | "too_short"
  | "too_long"
  | "needs_letter"
  | "needs_number"
  | "mismatch";

export type AuthIssue = { field: AuthField; code: AuthIssueCode };

export type Validated<T> = { ok: true; value: T } | { ok: false; issues: AuthIssue[] };

export type SignInInput = { email: string; password: string };
export type PasswordResetRequest = { email: string };
export type NewPasswordInput = { password: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

function fieldOf(raw: unknown, key: string): unknown {
  if (typeof raw !== "object" || raw === null) return undefined;
  return (raw as Record<string, unknown>)[key];
}

export function normalizeEmail(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function checkEmail(value: unknown): AuthIssue | null {
  const email = normalizeEmail(value);
  if (!email) return { field: "email", code: "required" };
  if (email.length > EMAIL_MAX_LENGTH) return { field: "email", code: "too_long" };
  if (!EMAIL_PATTERN.test(email)) return { field: "email", code: "invalid_email" };
  return null;
}

/** The rule for an existing password: only length is checked. */
export function checkExistingPassword(value: unknown): AuthIssue | null {
  if (typeof value !== "string" || value.length === 0) {
    return { field: "password", code: "required" };
  }
  if (value.length > PASSWORD_MAX_LENGTH) return { field: "password", code: "too_long" };
  return null;
}

/** The rule for a new password: length, one letter and one digit. */
export function checkNewPassword(value: unknown): AuthIssue | null {
  if (typeof value !== "string" || value.length === 0) {
    return { field: "password", code: "required" };
  }
  if (value.length < PASSWORD_MIN_LENGTH) return { field: "password", code: "too_short" };
  if (value.length > PASSWORD_MAX_LENGTH) return { field: "password", code: "too_long" };
  if (!/[a-zA-Z]/.test(value)) return { field: "password", code: "needs_letter" };
  if (!/[0-9]/.test(value)) return { field: "password", code: "needs_number" };
  return null;
}

export function validatePasswordResetRequest(raw: unknown): Validated<PasswordResetRequest> {
  const email = fieldOf(raw, "email");
  const issue = checkEmail(email);
  if (issue) return { ok: false, issues: [issue] };
  return { ok: true, value: { email: normalizeEmail(email) } };
}

export function validateSignInInput(raw: unknown): Validated<SignInInput> {
  const rawEmail = fieldOf(raw, "email");
  const rawPassword = fieldOf(raw, "password");

  const issues: AuthIssue[] = [];
  const emailIssue = checkEmail(rawEmail);
  if (emailIssue) issues.push(emailIssue);
  const passwordIssue = checkExistingPassword(rawPassword);
  if (passwordIssue) issues.push(passwordIssue);

  if (issues.length > 0) return { ok: false, issues };

  return {
    ok: true,
    value: {
      email: normalizeEmail(rawEmail),
      password: typeof rawPassword === "string" ? rawPassword : "",
    },
  };
}

export function validateNewPasswordInput(raw: unknown): Validated<NewPasswordInput> {
  const rawPassword = fieldOf(raw, "password");
  const rawConfirm = fieldOf(raw, "confirmPassword");

  const issues: AuthIssue[] = [];
  const passwordIssue = checkNewPassword(rawPassword);
  if (passwordIssue) issues.push(passwordIssue);

  if (typeof rawConfirm !== "string" || rawConfirm.length === 0) {
    issues.push({ field: "confirmPassword", code: "required" });
  } else if (rawConfirm !== rawPassword) {
    issues.push({ field: "confirmPassword", code: "mismatch" });
  }

  if (issues.length > 0) return { ok: false, issues };

  return { ok: true, value: { password: typeof rawPassword === "string" ? rawPassword : "" } };
}
