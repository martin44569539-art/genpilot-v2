import type { AuthFailureCode, AuthField, AuthIssue, AuthIssueCode } from "@genpilot/security";

const CODE_MESSAGES: Record<AuthFailureCode, string> = {
  invalid_input: "Revisa los campos marcados.",
  invalid_credentials: "El correo o la contraseña no son correctos.",
  email_not_confirmed: "Confirma tu correo antes de entrar.",
  not_operator: "Esta cuenta no tiene acceso a GenPilot.",
  rate_limited: "Demasiados intentos. Espera un minuto y vuelve a probar.",
  weak_password: "Esa contraseña es demasiado débil.",
  no_session: "El enlace caducó. Pide otro correo de recuperación.",
  not_configured: "El acceso no está configurado: faltan las claves de Supabase.",
  unknown: "No se pudo completar la acción. Inténtalo de nuevo.",
};

const ISSUE_MESSAGES: Record<AuthIssueCode, string> = {
  required: "Este campo es obligatorio.",
  invalid_email: "Escribe un correo válido.",
  too_short: "Escribe al menos 12 caracteres.",
  too_long: "El valor es demasiado largo.",
  needs_letter: "Incluye al menos una letra.",
  needs_number: "Incluye al menos un número.",
  mismatch: "Las dos contraseñas no coinciden.",
};

export function describeAuthCode(code: AuthFailureCode | undefined): string | null {
  if (!code) return null;
  return CODE_MESSAGES[code];
}

export function describeIssue(issue: AuthIssue): string {
  return ISSUE_MESSAGES[issue.code];
}

export function fieldError(
  issues: readonly AuthIssue[] | undefined,
  field: AuthField,
): string | undefined {
  const issue = issues?.find((candidate) => candidate.field === field);
  return issue ? describeIssue(issue) : undefined;
}

/** The one line shown above a form. Field errors stay next to the field. */
export function formAlert(state: {
  status: string;
  code?: AuthFailureCode;
  issues?: readonly AuthIssue[];
}): string | null {
  if (state.status !== "error") return null;
  if (state.code === "invalid_input" && state.issues && state.issues.length > 0) {
    return "Revisa los campos marcados.";
  }
  return describeAuthCode(state.code);
}
