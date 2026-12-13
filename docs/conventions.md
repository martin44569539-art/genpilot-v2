# Conventions

## Code

- TypeScript strict mode. No `any`, no `@ts-ignore`, no non-null `!` to hide a
  type error. Use `unknown` and narrow it.
- Use `import type` for type-only imports.
- Name folders and files with kebab-case. Name React components with PascalCase.
- Keep comments in English. Keep user-facing text in the product language.

## Packages

- One purpose per package. Add a new package only when the code is shared by
  more than one workspace member.
- Every package exports its public API from `src/index.ts`. Everything else is
  private.
- Import other packages by name (`@genpilot/<name>`), never by path.

## Environment

- Add every new variable to `.env.example` in the same change.
- Public values use the `NEXT_PUBLIC_` prefix. Secrets never do.
- The service role key is server-only. Do not expose it to client code.

## Git

- Branches: `feat/...`, `fix/...`, `chore/...`, `docs/...`.
- Commits: short imperative subject, one topic per commit.
- A pull request must pass CI before merge.

## Definition of done

- `pnpm check` passes.
- Docs and `.env.example` match the change.
- No secrets or generated folders in the diff.
