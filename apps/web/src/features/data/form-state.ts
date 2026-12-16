import type { DataIssue } from "@genpilot/shared";

export type DataFormStatus = "idle" | "error" | "success";

export type DataFormState = {
  status: DataFormStatus;
  message?: string;
  issues?: readonly DataIssue[];
};

export const INITIAL_DATA_STATE: DataFormState = { status: "idle" };
