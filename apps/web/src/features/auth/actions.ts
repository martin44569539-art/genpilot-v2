"use server";

import { sanitizeRedirectPath } from "@genpilot/security";
import { redirect } from "next/navigation";
import { createRequestAuthenticationService } from "@/lib/auth";
import type { AuthFormState } from "@/features/auth/form-state";

function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function signInAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const service = await createRequestAuthenticationService();
  const result = await service.signIn({
    email: readField(formData, "email"),
    password: readField(formData, "password"),
  });

  if (!result.ok) {
    return { status: "error", code: result.code, issues: result.issues };
  }

  redirect(sanitizeRedirectPath(readField(formData, "next")));
}

export async function signOutAction(): Promise<void> {
  const service = await createRequestAuthenticationService();
  await service.signOut();
  redirect("/login");
}

export async function recoverPasswordAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const service = await createRequestAuthenticationService();
  const result = await service.requestPasswordReset({ email: readField(formData, "email") });

  if (!result.ok) {
    return { status: "error", code: result.code, issues: result.issues };
  }

  return { status: "success" };
}

export async function resetPasswordAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const service = await createRequestAuthenticationService();
  const result = await service.setNewPassword({
    password: readField(formData, "password"),
    confirmPassword: readField(formData, "confirmPassword"),
  });

  if (!result.ok) {
    return { status: "error", code: result.code, issues: result.issues };
  }

  const signOut = await service.signOut();
  if (!signOut.ok) return { status: "success" };

  redirect("/login?reset=1");
}
