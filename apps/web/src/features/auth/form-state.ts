import type { AuthFailureCode, AuthIssue } from "@genpilot/security";

export type AuthFormStatus = "idle" | "error" | "success";

export type AuthFormState = {
  status: AuthFormStatus;
  code?: AuthFailureCode;
  issues?: readonly AuthIssue[];
};

export const INITIAL_AUTH_STATE: AuthFormState = { status: "idle" };
