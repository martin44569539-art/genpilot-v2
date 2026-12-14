"use client";

import { Button, Field, Input } from "@genpilot/ui";
import { useActionState } from "react";
import Link from "next/link";
import { resetPasswordAction } from "@/features/auth/actions";
import { INITIAL_AUTH_STATE } from "@/features/auth/form-state";
import { fieldError, formAlert } from "@/features/auth/messages";

/** Sets a new password after the recovery link established a session. */
export function ResetPasswordForm({ configured }: { configured: boolean }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, INITIAL_AUTH_STATE);
  const alert = formAlert(state);

  return (
    <form className="auth__card" action={formAction} noValidate>
      <div className="auth__heading">
        <h1 className="auth__title">Nueva contraseña</h1>
        <p className="auth__text">Mínimo 12 caracteres, con una letra y un número.</p>
      </div>

      {!configured ? (
        <p className="auth__notice" role="status">
          Falta configurar Supabase. No se puede guardar la contraseña.
        </p>
      ) : null}

      {alert ? (
        <p className="auth__error" role="alert">
          {alert}
        </p>
      ) : null}

      <Field id="password" label="Contraseña nueva" error={fieldError(state.issues, "password")}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={fieldError(state.issues, "password") ? true : undefined}
        />
      </Field>

      <Field
        id="confirmPassword"
        label="Repite la contraseña"
        error={fieldError(state.issues, "confirmPassword")}
      >
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={fieldError(state.issues, "confirmPassword") ? true : undefined}
        />
      </Field>

      <Button type="submit" loading={pending} disabled={!configured}>
        Guardar contraseña
      </Button>

      <div className="auth__links">
        <Link href="/login">Volver al acceso</Link>
      </div>
    </form>
  );
}
