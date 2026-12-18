import type { TableName } from "../schema/tables";

/**
 * Who may do what on each table, in one place.
 *
 * - `own`: the user's own row
 * - `member`: any member of the row's workspace
 * - `writer`: workspace owner or editor
 * - `owner`: workspace owner only
 * - `operator`: an operator profile
 * - `actor`: the row names the caller as actor
 * - `authenticated`: any signed-in user
 * - `none`: no policy; only the service role may write
 */
export type PolicyRule =
  | "own"
  | "member"
  | "writer"
  | "owner"
  | "operator"
  | "actor"
  | "owner-or-self"
  | "authenticated"
  | "none";

export type TablePolicies = {
  select: PolicyRule;
  insert: PolicyRule;
  update: PolicyRule;
  delete: PolicyRule;
};

export const POLICY_MATRIX: Record<TableName, TablePolicies> = {
  profiles: { select: "own", insert: "none", update: "own", delete: "none" },
  operators: { select: "operator", insert: "none", update: "none", delete: "none" },
  workspaces: { select: "member", insert: "authenticated", update: "owner", delete: "owner" },
  workspace_members: {
    select: "member",
    insert: "owner",
    update: "owner",
    delete: "owner-or-self",
  },
  projects: { select: "member", insert: "writer", update: "writer", delete: "owner" },
  applications: { select: "member", insert: "writer", update: "writer", delete: "owner" },
  agents: { select: "member", insert: "writer", update: "writer", delete: "owner" },
  agent_tools: { select: "member", insert: "writer", update: "writer", delete: "writer" },
  application_versions: { select: "member", insert: "writer", update: "writer", delete: "owner" },
  artifact_versions: { select: "member", insert: "writer", update: "writer", delete: "writer" },
  knowledge_sources: { select: "member", insert: "writer", update: "writer", delete: "writer" },
  knowledge_chunks: { select: "member", insert: "writer", update: "writer", delete: "writer" },
  configurations: { select: "member", insert: "writer", update: "writer", delete: "writer" },
  library_items: { select: "member", insert: "writer", update: "writer", delete: "writer" },
  conversations: { select: "member", insert: "writer", update: "writer", delete: "writer" },
  messages: { select: "member", insert: "writer", update: "writer", delete: "writer" },
  build_requests: { select: "member", insert: "writer", update: "writer", delete: "owner" },
  artifacts: { select: "member", insert: "writer", update: "writer", delete: "writer" },
  execution_jobs: { select: "member", insert: "writer", update: "writer", delete: "owner" },
  deployments: { select: "member", insert: "writer", update: "writer", delete: "owner" },
  audit_events: { select: "member", insert: "actor", update: "none", delete: "none" },
};

/** Storage buckets are protected by their own policies on `storage.objects`. */
export const STORAGE_POLICIES: TablePolicies = {
  select: "member",
  insert: "writer",
  update: "writer",
  delete: "writer",
};
