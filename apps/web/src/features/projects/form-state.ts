import type { DataIssue } from "@genpilot/shared";

export type ProjectFormState = {
  status: "idle" | "error" | "success";
  message?: string;
  issues?: readonly DataIssue[];
};

export const INITIAL_PROJECT_STATE: ProjectFormState = { status: "idle" };
