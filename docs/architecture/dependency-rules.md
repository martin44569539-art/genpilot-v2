# Dependency rules

Every module has a fixed place in the graph. This file is the rule; the
boundary table with responsibilities is in
[module-boundaries.md](./module-boundaries.md).

## The graph

```text
                    +---------+
                    |   web   |
                    +----+----+
             +-----------+-----------+
             v           v           v
        +---------+  +--------+  +--------+
        |   ui    |  | config |  |shared  |
        +----+----+  +---+----+  +---+----+
             |           |           |
             +-----+-----+-----------+
                   v
              +---------+
              |  types  |
              +---------+
```

Arrows point at the imported module. The graph has no arrows back up, so it
cannot contain a cycle.

`security` and `database` sit beside `ui` and `config`, and only the app imports
them:

```text
web  ->  security         security  ->  (nothing at runtime)
web  ->  database         database  ->  (nothing at runtime)
web  ->  project-manager  project-manager  ->  database, shared
web  ->  multimodal       multimodal       ->  ai-engine, shared, types, config
web  ->  chat             chat             ->  database, ai-engine, shared, types
```

Services sit beside the app:

```text
services/<name>  ->  shared, config, types
```

## Forbidden edges

| Edge                                                                     | Why it is forbidden                                          |
| ------------------------------------------------------------------------ | ------------------------------------------------------------ |
| `types` -> anything                                                      | The base of the graph must stay independent                  |
| `shared` -> `ui`, `web`, `config`                                        | Helpers must run in any environment, including a worker      |
| `ui` -> `web`                                                            | Components never know a route                                |
| `config` -> `shared`, `ui`, `web`                                        | Settings are read, not computed from product code            |
| `security` -> anything                                                   | Security rules must run without a provider or a framework    |
| `database` -> anything                                                   | The data layer must run without a provider or a framework    |
| `project-manager` -> anything except `database` and `shared`             | Use cases validate with shared helpers and call repositories |
| `multimodal` -> anything except `ai-engine`, `shared`, `types`, `config` | Multimodal helpers build on the AI engine and shared helpers |
| `chat` -> anything except `database`, `ai-engine`, `shared`, `types`     | Chat orchestrates stored messages with the AI engine only    |
| `ui`, `shared`, `config` -> `security`                                   | Only the app applies a security rule                         |
| `ui`, `shared`, `config`, `security`, `database` -> each other           | Only the app combines these rules                            |
| `web` -> `services/*` by import                                          | The two run in different processes                           |
| `services/a` -> `services/b`                                             | Services talk over a queue or HTTP, not by import            |
| any module -> `*.config.*`, `scripts/*`                                  | Tooling is not part of the product                           |

## How imports are written

```ts
// Correct
import { cn } from "@genpilot/shared";
import { Button } from "@genpilot/ui";
import type { ProjectId } from "@genpilot/types";
import { Card } from "./card";

// Wrong: reaches into another module
import { cn } from "../../packages/shared/src/index";
import { Button } from "@genpilot/ui/dist/button";
```

## Enforcement

| Layer                          | What it catches                                                                                   | Where                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------- | -------------------------------- |
| ESLint `no-restricted-imports` | Relative imports that leave the module; imports into another package's `src` or `dist`            | `eslint.config.mjs`              |
| `pnpm check:dependencies`      | Imports that the boundary table forbids; dependency cycles; relative imports that escape a module | `scripts/check-dependencies.mjs` |
| Typecheck                      | Missing exports from a public entry                                                               | `pnpm typecheck`                 |
| Review                         | A module that does its work in the wrong place                                                    | Pull request                     |

The check runs before lint and typecheck in `pnpm check` and in the CI. A
failure names the file, the line and the rule that broke.

## When a new edge is necessary

An edge is a design decision, not a detail.

1. Ask whether the code belongs in the importing module instead. Usually it
   does.
2. If not, is the code pure and framework-free? Then `packages/shared` is the
   place, and no new edge is needed.
3. If a new edge is still the answer, write an ADR: the context, the edge, the
   alternative you rejected and the risk.
4. Add the edge to the table in `scripts/check-dependencies.mjs` in the same
   pull request as the ADR.

## Circular dependencies

A cycle is never acceptable and has no exception. The check fails the build
when it finds one, so the repository cannot merge one. When the check reports a
cycle, break it by moving the shared piece down one layer, toward `types` or
`shared`. Do not silence the check.
