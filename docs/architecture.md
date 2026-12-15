# Architecture

The architecture rules live in [`docs/architecture/`](./architecture/). Start
with the system overview, then read the rule you need.

| File                                                        | Answers                                                                       |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------- |
| [system-overview.md](./architecture/system-overview.md)     | What the parts are, which layer each one sits in, how a request moves         |
| [module-boundaries.md](./architecture/module-boundaries.md) | What each module owns, which imports are allowed, how to add a module         |
| [dependency-rules.md](./architecture/dependency-rules.md)   | The dependency graph, the forbidden edges, how the rules are enforced         |
| [data-flow.md](./architecture/data-flow.md)                 | How data moves, where secrets live, how errors cross modules                  |
| [api-conventions.md](./architecture/api-conventions.md)     | Routes, bodies, responses, errors, versioning, contracts                      |
| [security.md](./architecture/security.md)                   | Who may enter, which permission is needed, how sessions and secrets stay safe |
| [database.md](./architecture/database.md)                   | Tables, relations, row-level policies, repositories and storage paths         |
| [decisions/](./architecture/decisions/README.md)            | Why each structural decision was made                                         |

## The short version

```text
types <- shared <- ui <- web
types <- config <- web
security <- web
database <- web
types <- shared, config <- services/*
```

- Arrows point one way. The graph has no cycle.
- A module imports another by package name only.
- Every package exports from `src/index.ts`. Everything else is private.
- `pnpm check:dependencies` fails the build on a forbidden import or a cycle.

## Commands

```bash
pnpm check:structure     # required folders and files exist
pnpm check:dependencies  # no forbidden imports, no cycles
pnpm check:secrets       # no public or committed credential
pnpm lint                # ESLint, import rules included
pnpm typecheck           # tsc --noEmit in every package
pnpm build               # Next.js production build
pnpm check               # all of the above, in that order
```
