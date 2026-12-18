import type { DatabaseDomain, TableName } from "../schema/tables";

/** Migration manifest. The SQL files live in `supabase/migrations`. */

export const MIGRATION_DIRECTORY = "supabase/migrations";

export const SEED_FILE = "supabase/seed/seed.sql";

export type Migration = {
  id: string;
  domain: DatabaseDomain;
  file: string;
  tables: readonly TableName[];
  summary: string;
};

export const MIGRATIONS: readonly Migration[] = [
  {
    id: "0001",
    domain: "identity",
    file: "20261215000001_identity.sql",
    tables: ["profiles", "operators"],
    summary: "Profiles that mirror auth users, and the operator records.",
  },
  {
    id: "0002",
    domain: "workspaces",
    file: "20261215000002_workspaces.sql",
    tables: ["workspaces", "workspace_members"],
    summary: "Workspaces, their members and the membership helpers used by every policy.",
  },
  {
    id: "0003",
    domain: "projects",
    file: "20261215000003_projects.sql",
    tables: ["projects"],
    summary: "Projects inside a workspace.",
  },
  {
    id: "0004",
    domain: "applications",
    file: "20261215000004_applications.sql",
    tables: ["applications"],
    summary: "Applications inside a project.",
  },
  {
    id: "0005",
    domain: "configurations",
    file: "20261215000005_configurations.sql",
    tables: ["configurations"],
    summary: "Application settings per environment.",
  },
  {
    id: "0006",
    domain: "library",
    file: "20261215000006_library.sql",
    tables: ["library_items"],
    summary: "Reusable library items of a workspace.",
  },
  {
    id: "0007",
    domain: "conversations",
    file: "20261215000007_conversations.sql",
    tables: ["conversations", "messages"],
    summary: "Chat threads and their messages.",
  },
  {
    id: "0008",
    domain: "build-requests",
    file: "20261215000008_build_requests.sql",
    tables: ["build_requests"],
    summary: "Build requests raised by a user.",
  },
  {
    id: "0009",
    domain: "artifacts",
    file: "20261215000009_artifacts.sql",
    tables: ["artifacts"],
    summary: "Files produced by a build, stored in the artifacts bucket.",
  },
  {
    id: "0010",
    domain: "execution-jobs",
    file: "20261215000010_execution_jobs.sql",
    tables: ["execution_jobs"],
    summary: "Background jobs for builds, previews, deploys and cleanup.",
  },
  {
    id: "0011",
    domain: "deployments",
    file: "20261215000011_deployments.sql",
    tables: ["deployments"],
    summary: "Deployments of an application per environment.",
  },
  {
    id: "0012",
    domain: "audit",
    file: "20261215000012_audit.sql",
    tables: ["audit_events"],
    summary: "Append-only audit trail.",
  },
  {
    id: "0013",
    domain: "storage",
    file: "20261215000013_storage.sql",
    tables: [],
    summary: "Private storage buckets and their workspace policies.",
  },
  {
    id: "0014",
    domain: "conversations",
    file: "20261215000014_chat_state.sql",
    tables: [],
    summary: "Archive state on conversations and processing state on messages.",
  },
  {
    id: "0015",
    domain: "agents",
    file: "20261215000015_agents.sql",
    tables: ["agents", "agent_tools"],
    summary: "AI agents owned by an application and their authorized tools.",
  },
  {
    id: "0016",
    domain: "versions",
    file: "20261215000016_files_knowledge_versions.sql",
    tables: ["application_versions", "artifact_versions", "knowledge_sources", "knowledge_chunks"],
    summary: "Application and artifact versions plus per-agent knowledge sources and chunks.",
  },
];
