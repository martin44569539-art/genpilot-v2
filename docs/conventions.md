# Conventions

## Code

- TypeScript strict mode. No `any`, no `@ts-ignore`, no non-null `!` to hide a
  type error. Use `unknown` and narrow it.
- Use `import type` for type-only imports.
- Name folders and files with kebab-case. Name React components with PascalCase.
- Keep comments in English. Keep user-facing text in the product language.

## Naming

| Thing                    | Rule                                               | Example                            |
| ------------------------ | -------------------------------------------------- | ---------------------------------- |
| Folders and files        | kebab-case                                         | `project-card.tsx`, `data-flow.md` |
| React components         | PascalCase, one per file                           | `ProjectCard`                      |
| Functions and variables  | camelCase, verb first                              | `createProject`, `isOwner`         |
| Types, interfaces, enums | PascalCase, no `I` prefix                          | `Project`, `Env`                   |
| Constants                | UPPER_SNAKE_CASE                                   | `MAX_UPLOAD_BYTES`                 |
| Environment variables    | UPPER_SNAKE_CASE, `NEXT_PUBLIC_` for public values | `NEXT_PUBLIC_APP_URL`              |
| Workspace packages       | `@genpilot/<name>`, kebab-case                     | `@genpilot/shared`                 |
| HTTP paths               | plural kebab-case nouns                            | `/api/v1/api-keys`                 |
| JSON fields              | camelCase                                          | `createdAt`                        |
| Error codes              | snake_case strings                                 | `project_not_found`                |
| SQL tables and columns   | snake_case, tables plural                          | `build_requests`, `created_at`     |
| SQL migrations           | `YYYYMMDDHHMMSS_<domain>.sql`                      | `20261215000003_projects.sql`      |
| Git branches             | `feat/`, `fix/`, `chore/`, `docs/`                 | `feat/project-list`                |
| ADR files                | `NNNN-short-title.md`                              | `0001-layered-workspace.md`        |

Names stay in English in code and contracts. User-facing text follows the
product language. The API rules are in
[architecture/api-conventions.md](./architecture/api-conventions.md).

## Formatting

- Prettier owns the layout: quotes, semicolons, line width and line endings.
  Never format by hand and never argue with the tool.
- Run `pnpm format` before a commit. `pnpm format:check` runs in CI.
- ESLint owns correctness, Prettier owns layout. Do not add style rules to
  ESLint.

## Tests

- Name tests `*.test.ts` and place them by scope: `tests/unit` for one function
  or module, `tests/integration` for a flow that crosses a package boundary.
- Describe behavior, not implementation: `it("fails when the key is missing")`.
- One behavior per test. One reason to fail per test.
- A test imports a package by its public entry, never by a relative path into
  `src`.
- A test must pass with no network and no `.env.local`.

## Packages

- One purpose per package. Add a new package only when the code is shared by
  more than one workspace member.
- Every package exports its public API from `src/index.ts`. Everything else is
  private.
- Import other packages by name (`@genpilot/<name>`), never by path.
- Respect the dependency graph in
  [architecture/dependency-rules.md](./architecture/dependency-rules.md). Never
  create a cycle.

## Environment

- Add every new variable to `.env.example` in the same change.
- Public values use the `NEXT_PUBLIC_` prefix. Secrets never do.
- The service role key is server-only. Do not expose it to client code.

## Database

- One small migration per domain in `supabase/migrations/`. Enable row-level
  security and add the policies in the same file that creates the table.
- Keep the SQL catalogs in `packages/database` (`TABLE_NAMES`, `RELATIONS`,
  `POLICY_MATRIX`, `MIGRATIONS`) in step with the SQL. The schema test fails
  when they disagree.
- Repositories return `DatabaseResult<T>` and map rows to camel-case domain
  types. No raw row leaves the data layer.

## Git

- Branches: `feat/...`, `fix/...`, `chore/...`, `docs/...`.
- Commits: short imperative subject, one topic per commit.
- A pull request must pass CI before merge.

## Definition of done

- `pnpm check` passes: structure, dependencies, formatting, lint, typecheck,
  tests and build.
- New behavior has a test in `tests/unit` or `tests/integration`.
- Docs and `.env.example` match the change.
- No secrets or generated folders in the diff.
