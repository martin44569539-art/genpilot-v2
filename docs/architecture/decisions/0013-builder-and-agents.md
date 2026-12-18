# 0013 — Application builder and AI agents

## Status

Accepted — Phase 11 (in progress).

## Context

GenPilot V2 needs a central builder that turns conversational instructions into
applications, each with its own independent AI agents, tools and configuration.

## Decision

- Add `packages/builder` with instruction parsing, build planning and execution.
- Add database entities `agents` and `agent_tools` (migration 0015) with RLS.
- Reuse existing `applications`, `build_requests` and `artifacts` tables.
- Each application gets one primary agent created during the build.
- Tools are associated per agent through `agent_tools`, with a central catalog
  in code (`TOOL_CATALOG`).
- Provider and model stay configurable per agent.

## Consequences

- The builder depends on `project-manager`, `database`, `ai-engine`, `shared`
  and `types`.
- Tool execution and agent runtime are deferred to Phase 13.
- Incremental edits, versioning and preview are follow-ups.
