/** Domain names and the tables each domain owns. Keep in sync with the SQL migrations. */

export const DATABASE_DOMAINS = [
  "identity",
  "workspaces",
  "projects",
  "applications",
  "agents",
  "configurations",
  "library",
  "conversations",
  "build-requests",
  "artifacts",
  "execution-jobs",
  "deployments",
  "audit",
  "storage",
] as const;

export type DatabaseDomain = (typeof DATABASE_DOMAINS)[number];

export const TABLE_NAMES = [
  "profiles",
  "operators",
  "workspaces",
  "workspace_members",
  "projects",
  "applications",
  "agents",
  "agent_tools",
  "configurations",
  "library_items",
  "conversations",
  "messages",
  "build_requests",
  "artifacts",
  "execution_jobs",
  "deployments",
  "audit_events",
] as const;

export type TableName = (typeof TABLE_NAMES)[number];

export const TABLE_DOMAINS: Record<TableName, DatabaseDomain> = {
  profiles: "identity",
  operators: "identity",
  workspaces: "workspaces",
  workspace_members: "workspaces",
  projects: "projects",
  applications: "applications",
  agents: "agents",
  agent_tools: "agents",
  configurations: "configurations",
  library_items: "library",
  conversations: "conversations",
  messages: "conversations",
  build_requests: "build-requests",
  artifacts: "artifacts",
  execution_jobs: "execution-jobs",
  deployments: "deployments",
  audit_events: "audit",
};
