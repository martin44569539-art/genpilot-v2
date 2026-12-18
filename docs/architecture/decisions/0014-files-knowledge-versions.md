# 0014 — Files, knowledge, versions and generated projects

## Status

Accepted — Phase 12.

## Context

Applications need to keep their generated files, versions and per-agent knowledge,
with history and access control.

## Decision

- Add migration 0016 with `application_versions`, `artifact_versions`,
  `knowledge_sources` and `knowledge_chunks`.
- Version numbers are monotonic per parent and never overwrite a published
  application version.
- Knowledge sources belong to an agent; chunks are stored with a generated
  tsvector column for text search.
- Retrieval starts with text search in `packages/knowledge`; vector search is
  deferred until a demonstrated need.
- Access is enforced by row-level policies scoped to the workspace.

## Consequences

- `packages/knowledge` provides chunking, text search and version helpers.
- Repositories live in `packages/database/repositories`.
- Isolation is checked by integration tests.
