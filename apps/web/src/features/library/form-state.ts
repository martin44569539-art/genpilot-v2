import type { DataIssue } from "@genpilot/shared";

export type LibraryFormState = {
  status: "idle" | "error" | "success";
  message?: string;
  issues?: readonly DataIssue[];
};

export const INITIAL_LIBRARY_STATE: LibraryFormState = { status: "idle" };
