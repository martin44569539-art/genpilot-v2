import type { DataIssue } from "@genpilot/shared";

export type WorkspaceActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  issues?: readonly DataIssue[];
};

export const INITIAL_WORKSPACE_STATE: WorkspaceActionState = { status: "idle" };
