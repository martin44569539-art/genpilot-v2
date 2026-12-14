import type { Metadata } from "next";
import { sanitizeRedirectPath } from "@genpilot/security";
import { SignInForm } from "@/features/auth/sign-in-form";
import { readSupabaseConfig } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string }>;
}) {
  const params = await searchParams;

  return (
    <>
      {params.reset === "1" ? (
        <p className="auth__success" role="status">
          Contraseña actualizada. Entra con la nueva.
        </p>
      ) : null}
      <SignInForm
        next={sanitizeRedirectPath(params.next)}
        configured={Boolean(readSupabaseConfig())}
      />
    </>
  );
}
