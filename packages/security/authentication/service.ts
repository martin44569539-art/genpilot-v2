import { isOperatorEmail } from "../authorization/operator";
import type { AuditRecorder } from "../audit/audit";
import {
  authFailure,
  authSuccess,
  type AuthGateway,
  type AuthResult,
  type AuthUser,
} from "./types";
import {
  validateNewPasswordInput,
  validatePasswordResetRequest,
  validateSignInInput,
} from "../validation/input";

export type AuthenticationOptions = {
  gateway: AuthGateway;
  /** Only these addresses may sign in. An empty list signs nobody in. */
  operatorEmails: readonly string[];
  /** Where the recovery link returns the user. */
  resetRedirectTo: string;
  audit?: AuditRecorder;
};

export type AuthenticationService = {
  signIn(raw: unknown): Promise<AuthResult<AuthUser>>;
  signOut(): Promise<AuthResult<null>>;
  requestPasswordReset(raw: unknown): Promise<AuthResult<null>>;
  setNewPassword(raw: unknown): Promise<AuthResult<null>>;
};

/**
 * Sign-in, sign-out, recovery and password change.
 * The allowlist is checked after the provider accepts the credentials, so a
 * stranger with a Supabase account cannot enter.
 */
export function createAuthenticationService(options: AuthenticationOptions): AuthenticationService {
  const { gateway, operatorEmails, resetRedirectTo, audit } = options;

  return {
    async signIn(raw: unknown): Promise<AuthResult<AuthUser>> {
      const parsed = validateSignInInput(raw);
      if (!parsed.ok) {
        await audit?.record({
          action: "auth.sign_in_failed",
          outcome: "failure",
          reason: "invalid_input",
        });
        return authFailure("invalid_input", parsed.issues);
      }

      const result = await gateway.signInWithPassword(parsed.value);
      if (!result.ok) {
        await audit?.record({
          actorEmail: parsed.value.email,
          action: "auth.sign_in_failed",
          outcome: "failure",
          reason: result.code,
        });
        return result;
      }

      if (!isOperatorEmail(result.value.email, operatorEmails)) {
        await gateway.signOut();
        await audit?.record({
          actorEmail: result.value.email,
          action: "auth.sign_in_failed",
          outcome: "failure",
          reason: "not_operator",
        });
        return authFailure("not_operator");
      }

      await audit?.record({
        actorId: result.value.id,
        actorEmail: result.value.email,
        action: "auth.sign_in",
        outcome: "success",
      });
      return result;
    },

    async signOut(): Promise<AuthResult<null>> {
      const result = await gateway.signOut();
      await audit?.record({
        action: "auth.sign_out",
        outcome: result.ok ? "success" : "failure",
        reason: result.ok ? null : result.code,
      });
      return result;
    },

    async requestPasswordReset(raw: unknown): Promise<AuthResult<null>> {
      const parsed = validatePasswordResetRequest(raw);
      if (!parsed.ok) {
        await audit?.record({
          action: "auth.password_reset_requested",
          outcome: "failure",
          reason: "invalid_input",
        });
        return authFailure("invalid_input", parsed.issues);
      }

      // The answer is the same for an unknown address, so the form cannot be
      // used to learn which account exists.
      if (!isOperatorEmail(parsed.value.email, operatorEmails)) {
        await audit?.record({
          actorEmail: parsed.value.email,
          action: "auth.password_reset_requested",
          outcome: "failure",
          reason: "not_operator",
        });
        return authSuccess(null);
      }

      const result = await gateway.requestPasswordReset({
        email: parsed.value.email,
        redirectTo: resetRedirectTo,
      });

      await audit?.record({
        actorEmail: parsed.value.email,
        action: "auth.password_reset_requested",
        outcome: result.ok ? "success" : "failure",
        reason: result.ok ? null : result.code,
      });

      return result.ok ? authSuccess(null) : result;
    },

    async setNewPassword(raw: unknown): Promise<AuthResult<null>> {
      const parsed = validateNewPasswordInput(raw);
      if (!parsed.ok) {
        await audit?.record({
          action: "auth.password_updated",
          outcome: "failure",
          reason: "invalid_input",
        });
        return authFailure("invalid_input", parsed.issues);
      }

      const result = await gateway.updatePassword(parsed.value);
      await audit?.record({
        action: "auth.password_updated",
        outcome: result.ok ? "success" : "failure",
        reason: result.ok ? null : result.code,
      });
      return result;
    },
  };
}
