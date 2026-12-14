import type { Role } from "@genpilot/security";

/** The account shown in the app frame. It comes from the server session. */
export type ShellUser = {
  email: string;
  role: Role;
};

export function roleLabel(role: Role): string {
  if (role === "owner") return "Operador privado";
  if (role === "operator") return "Operador";
  return "Lector";
}
