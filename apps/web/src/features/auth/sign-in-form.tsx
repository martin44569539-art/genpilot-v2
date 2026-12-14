"use client";

import { Button, Field, Input } from "@genpilot/ui";
import { useActionState } from "react";
import Link from "next/link";
import { signInAction } from "@/features/auth/actions";
import { INITIAL_AUTH_STATE } from "@/features/auth/form-state";
import { fieldError, formAlert } from "@/features/auth/messages";

export type SignInFormProps = {
  next: string;
  configured: boolean;
};

/** Email and password sign-in for the private operator account. */
export function SignInForm({ next, configured }: SignInFormProps) {
  const [state, formAction, pending] = useActionState(signInAction, INITIAL_AUTH_STATE);
  const alert = formAlert(state);

  return (
    <form className="auth__card" action={formAction} noValidate>
      <div className="auth__heading">
        <h1 className="auth__title">Entrar en GenPilot</h1>
        <p className="auth__text">Acceso privado. Usa la cuenta de operador.</p>
      </div>

      {!configured ? (
        <p className="auth__notice" role="status">
          Falta configurar Supabase. Define <code>NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en <code>.env.local</code>.
        </p>
      ) : null}

      {alert ? (
        <p className="auth__error" role="alert">
          {alert}
        </p>
      ) : null}

      <input type="hidden" name="next" value={next} />

      <Field id="email" label="Correo" error={fieldError(state.issues, "email")}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={fieldError(state.issues, "email") ? true : undefined}
        />
      </Field>

      <Field id="password" label="Contraseña" error={fieldError(state.issues, "password")}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={fieldError(state.issues, "password") ? true : undefined}
        />
      </Field>

      <Button type="submit" loading={pending} disabled={!configured}>
        Entrar
      </Button>

      <div className="auth__links">
        <Link href="/recuperar">Olvidé la contraseña</Link>
      </div>
    </form>
  );
}
