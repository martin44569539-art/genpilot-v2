import {
  authFailure,
  authSuccess,
  type AuthFailureCode,
  type AuthGateway,
  type AuthResult,
  type AuthUser,
} from "@genpilot/security";
import type { ServerSupabaseClient } from "@/lib/supabase/server";

/** Maps a provider error to our own code. The provider text never leaves here. */
export function mapAuthError(message: string | undefined): AuthFailureCode {
  const text = (message ?? "").toLowerCase();
  if (text.includes("invalid login credentials") || text.includes("invalid_credentials")) {
    return "invalid_credentials";
  }
  if (text.includes("email not confirmed")) return "email_not_confirmed";
  if (text.includes("rate limit") || text.includes("too many")) return "rate_limited";
  if (text.includes("password should be") || text.includes("weak")) return "weak_password";
  if (text.includes("session missing") || text.includes("no session")) return "no_session";
  return "unknown";
}

function toUser(id: string | undefined, email: string | undefined): AuthUser | null {
  if (!id || !email) return null;
  return { id, email };
}

/** The Supabase implementation of the `AuthGateway` port. */
export function createSupabaseAuthGateway(supabase: ServerSupabaseClient): AuthGateway {
  return {
    async signInWithPassword({ email, password }): Promise<AuthResult<AuthUser>> {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return authFailure(mapAuthError(error.message));
      const user = toUser(data.user?.id, data.user?.email);
      if (!user) return authFailure("unknown");
      return authSuccess(user);
    },

    async signOut(): Promise<AuthResult<null>> {
      const { error } = await supabase.auth.signOut();
      if (error) return authFailure(mapAuthError(error.message));
      return authSuccess(null);
    },

    async requestPasswordReset({ email, redirectTo }): Promise<AuthResult<null>> {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) return authFailure(mapAuthError(error.message));
      return authSuccess(null);
    },

    async updatePassword({ password }): Promise<AuthResult<null>> {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return authFailure(mapAuthError(error.message));
      return authSuccess(null);
    },
  };
}

/** Used when the environment has no Supabase values. It never pretends to work. */
export function createUnavailableAuthGateway(): AuthGateway {
  return {
    signInWithPassword: async () => authFailure("not_configured"),
    signOut: async () => authFailure("not_configured"),
    requestPasswordReset: async () => authFailure("not_configured"),
    updatePassword: async () => authFailure("not_configured"),
  };
}
