# 0011 — Chat package for conversations and streaming

- Status: accepted
- Date: 2026-12-18

## Context

Phase 9 adds persistent chat, message state, context building, modes and
streaming. Putting those rules in pages or route handlers would spread the
conversation lifecycle across the app and bypass the module boundaries. The app
must not call providers directly; `@genpilot/ai-engine` already owns provider
infrastructure.

## Decision

Add the workspace package `@genpilot/chat` at `packages/chat/`. It may import
`@genpilot/database`, `@genpilot/ai-engine`, `@genpilot/shared` and
`@genpilot/types`. Only `apps/web` imports it. It must not use React, `next/*`,
provider HTTP directly, environment reads or the service role.

Streaming stays in the AI engine (`AiProvider.stream`) using standard web APIs,
so the chat package depends on the engine's public interface only.

## Consequences

- Conversation, message, context and provider-adapter rules have one owner.
- The dependency check enforces the new edges.
- The multimodal package remains separate and is not created in this phase.
- The app owns routes, SSE framing and UI; the package stays portable for
  Cloudflare Workers and background services.
