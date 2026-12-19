# 0015 — Runtime, agents and MCP execution

## Status

Accepted — Phase 13.

## Context

Generated applications must compile, run and serve their agent with authorized
MCP tools in isolated environments.

## Decision

- Add `packages/runtime` with build runner, app runtime, agent runtime, MCP
  manager, visitor sessions, limits and secrets.
- Keep application runtime separate from agent runtime.
- Store secrets server-side with AES-256-GCM.
- Scope MCP connections to an application and an explicit allow-list.
- Enforce limits per application and agent.

## Consequences

- Runtime is provider-agnostic and testable without network.
- New package registered in dependency graph and structure checks.
