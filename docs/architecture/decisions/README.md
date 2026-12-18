# Architecture decisions

One file per decision. A decision that changes module boundaries, data flow or
an API contract needs one.

## Format

```text
NNNN-short-title.md
```

Number in order, never rename a file, never edit a decision later. A new
decision supersedes an old one and links to it.

## Template

```markdown
# NNNN — Title

- Status: proposed | accepted | superseded by NNNN
- Date: YYYY-MM-DD

## Context

What forces the decision. Facts, not opinions.

## Decision

What we do, in one short paragraph.

## Consequences

What becomes easy, what becomes hard, and what we accept.
```

## Index

| Number                                            | Title                                                         | Status   |
| ------------------------------------------------- | ------------------------------------------------------------- | -------- |
| [0001](./0001-layered-workspace.md)               | Layered workspace with a one-way dependency graph             | accepted |
| [0002](./0002-public-entry-per-package.md)        | One public entry per package                                  | accepted |
| [0003](./0003-versioned-http-apis.md)             | Versioned HTTP APIs with a single error envelope              | accepted |
| [0004](./0004-app-service-boundary.md)            | App and services are separate deployables                     | accepted |
| [0005](./0005-security-package.md)                | Security rules in one package, provider behind a port         | accepted |
| [0006](./0006-database-package-and-migrations.md) | A database package, one migration per domain, policies in SQL | accepted |
| [0007](./0007-web-data-access-and-storage.md)     | Web data access and storage through the session client        | accepted |
| [0008](./0008-project-manager-package.md)         | Project manager package for project use cases                 | accepted |
| [0009](./0009-ai-engine-package.md)               | AI engine package for provider infrastructure                 | accepted |
| [0010](./0010-multimodal-package.md)              | Multimodal package for media handling                         | accepted |
| [0011](./0011-chat-package.md)                    | Chat package for conversations and streaming                  | accepted |
