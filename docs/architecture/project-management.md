# Project management

Phase 7 adds the first usable product screens before AI. They use the session
client from [ADR 0007](./decisions/0007-web-data-access-and-storage.md) and the
use cases of [`@genpilot/project-manager`](./decisions/0008-project-manager-package.md).

## Package

`packages/project-manager/` holds framework-free use cases over
`DatabaseClient`:

| Folder          | Use cases                                                                                                         |
| --------------- | ----------------------------------------------------------------------------------------------------------------- |
| `projects/`     | `createProject`, `updateProject`, `deleteProject`, `getProjectDetails`, `listWorkspaceProjects`, `filterProjects` |
| `applications/` | `createApplication`, `updateApplication`, `deleteApplication`, `listProjectApplications`                          |
| `workspace/`    | `findPrimaryWorkspace`, `getWorkspaceOverview`, `updateWorkspaceSettings`, `roleForUser`                          |

Each function validates input with `@genpilot/shared`, calls repositories from
`@genpilot/database` and returns `ManagerResult`. The package imports only
`@genpilot/database` and `@genpilot/shared`; only `apps/web` imports it.

## Screens

| Route                    | Feature folder (`apps/web/src/features/`) | What it does                                                                     |
| ------------------------ | ----------------------------------------- | -------------------------------------------------------------------------------- |
| `/`                      | `dashboard/`                              | Inicio: counters, quick actions, recent projects and library items               |
| `/proyectos`             | `projects/`                               | List, search and filter projects by status, create a project                     |
| `/proyectos/[projectId]` | `projects/`                               | Edit or delete a project, manage its applications, move to previous/next project |
| `/biblioteca`            | `library/`                                | List, search and filter library resources by kind and status, upload files       |
| `/biblioteca/[itemId]`   | `library/`                                | Edit or delete one library resource                                              |
| `/espacio`               | `workspace/`                              | Workspace name and slug (owner only) and member list                             |
| `/chat`                  | `chat/`                                   | Persistent chat with streaming and modes (Phase 9); see [chat.md](./chat.md)     |

`apps/web/src/lib/workspace.ts` loads the session, the request database client
and the user's workspace with its role. Server components and server actions
use it, so every screen checks the session itself. The sidebar shows the
projects of the workspace for navigation between them.

## Persistence

Every write goes through a Server Action that validates the edge, checks the
`chat:write` permission and the workspace role, calls one
`@genpilot/project-manager` function (or the library repository with shared
validation) and revalidates the layout. Rows are stored in Supabase under
row-level policies, so a new session after sign-out reads the same data.

Project status is `active` or `archived`. Application status is `draft`,
`building`, `ready`, `failed` or `archived`. Library resources have kind
`component`, `template`, `prompt`, `asset` or `snippet`, and status `draft`,
`published` or `archived`.
