"use client";

import { Button, Field, Input } from "@genpilot/ui";
import { useActionState } from "react";
import Link from "next/link";
import { recoverPasswordAction } from "@/features/auth/actions";
import { INITIAL_AUTH_STATE } from "@/features/auth/form-state";
import { fieldError, formAlert } from "@/features/auth/messages";

/** Asks for a recovery link. The answer never says whether the account exists. */
export function RecoverForm({ configured }: { configured: boolean }) {
  const [state, formAction, pending] = useActionState(recoverPasswordAction, INITIAL_AUTH_STATE);
  const alert = formAlert(state);

  return (
    <form className="auth__card" action={formAction} noValidate>
      <div className="auth__heading">
        <h1 className="auth__title">Recuperar acceso</h1>
        <p className="auth__text">Te enviamos un enlace para elegir una contraseña nueva.</p>
      </div>

      {!configured ? (
        <p className="auth__notice" role="status">
          Falta configurar Supabase. El correo no se puede enviar todavía.
        </p>
      ) : null}

      {state.status === "success" ? (
        <p className="auth__success" role="status">
          Si la cuenta existe, el correo ya va en camino. Revisa la bandeja de entrada.
        </p>
      ) : null}

      {alert ? (
        <p className="auth__error" role="alert">
          {alert}
        </p>
      ) : null}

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

      <Button type="submit" loading={pending} disabled={!configured}>
        Enviar enlace
      </Button>

      <div className="auth__links">
        <Link href="/login">Volver al acceso</Link>
      </div>
    </form>
  );
}
