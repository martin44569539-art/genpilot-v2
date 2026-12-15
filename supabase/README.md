# Supabase

The database home of GenPilot.

- `migrations/` — one small SQL migration per domain, applied in file name
  order. Every table enables row-level security in the same migration that
  creates it.
- `seed/seed.sql` — local demo data. It is safe to run more than once.
- `config.toml` — Supabase CLI settings for the local stack.

The TypeScript side (types, repositories, the policy matrix and the migration
manifest) lives in `packages/database`. The model and the rules are in
[docs/architecture/database.md](../docs/architecture/database.md).

## Domains and migrations

| Migration                           | Domain         | Tables                            |
| ----------------------------------- | -------------- | --------------------------------- |
| `20261215000001_identity.sql`       | identity       | `profiles`, `operators`           |
| `20261215000002_workspaces.sql`     | workspaces     | `workspaces`, `workspace_members` |
| `20261215000003_projects.sql`       | projects       | `projects`                        |
| `20261215000004_applications.sql`   | applications   | `applications`                    |
| `20261215000005_configurations.sql` | configurations | `configurations`                  |
| `20261215000006_library.sql`        | library        | `library_items`                   |
| `20261215000007_conversations.sql`  | conversations  | `conversations`, `messages`       |
| `20261215000008_build_requests.sql` | build requests | `build_requests`                  |
| `20261215000009_artifacts.sql`      | artifacts      | `artifacts`                       |
| `20261215000010_execution_jobs.sql` | execution jobs | `execution_jobs`                  |
| `20261215000011_deployments.sql`    | deployments    | `deployments`                     |
| `20261215000012_audit.sql`          | audit          | `audit_events`                    |
| `20261215000013_storage.sql`        | storage        | buckets `artifacts` and `library` |

## Commands

```bash
supabase start        # local stack (needs Docker)
supabase db reset     # apply every migration and the seed
supabase db push      # apply pending migrations to the linked project
```

The tests apply every migration and the seed to an in-memory Postgres
(`@electric-sql/pglite`), so they need no Docker, no network and no
`.env.local`.
