# Chat and conversations

Phase 9 turns the `/chat` preview into a persistent, multi-provider chat. The
framework-free logic lives in [`@genpilot/chat`](./decisions/0011-chat-package.md);
the app adds routes, streaming responses and the interface.

## Package

`packages/chat/` owns no provider HTTP and no React:

| Folder               | Responsibility                                                                                       |
| -------------------- | ---------------------------------------------------------------------------------------------------- |
| `chat/`              | `runChatTurn`: validate, persist the user message, build context, stream, persist the answer         |
| `conversations/`     | Create, list, load, rename, archive, restore, link to project/application and delete                 |
| `messages/`          | User message dedupe by request id, assistant drafts, edits, deletions and recovery                   |
| `context/`           | Modes (`thinking`, `coding`, `creative`), system prompt, bounded history and attachments placeholder |
| `provider-adapters/` | Provider/model options and streaming through the public API of `@genpilot/ai-engine`                 |

`@genpilot/chat` imports only `@genpilot/database`, `@genpilot/ai-engine`,
`@genpilot/shared` and `@genpilot/types`. Only `apps/web` imports it.

## Models and providers

The chat never knows a provider HTTP shape. `provider-adapters/` asks the AI
engine for a registry, selects a provider and model with `selectModel` and uses
`AiProvider.stream` when present, or `complete` as a fallback. Every turn stores
the chosen `provider`, `model` and `mode` in the assistant message metadata.
Changing provider or model only changes the next request; the full message
history is loaded from the database, so context is kept.

A provider without an API key reports `unconfigured` and returns a typed error.
A failed response stays stored with `status = 'error'` and an error code. The
retry path reuses the same assistant row and the preceding user message, so a
retry never duplicates the question.

## Modes

`CHAT_MODES` defines three modes with their own instruction, AI task,
temperature and output limit:

| Mode       | Task        | Purpose                                 |
| ---------- | ----------- | --------------------------------------- |
| `thinking` | `reasoning` | Careful analysis and explicit reasoning |
| `coding`   | `code`      | Technical answers and code              |
| `creative` | `chat`      | More open proposals and writing         |

Every mode keeps the general project and application context.

## Context

`buildChatContext` builds the system prompt and the message list sent to the
model:

- System prompt: mode instruction, project name/slug/description and status,
  applications of the project, active application and conversation title.
- History: completed user and assistant messages in chronological order. Failed,
  cancelled or empty assistant answers are not sent.
- Budget: `DEFAULT_CONTEXT_CHAR_BUDGET` (24 000 characters). Older messages are
  dropped first; the latest message is always kept.
- Attachments: `ContextAttachment` accepts `document`, `image` and `audio`
  descriptors for Phase 10. Phase 9 only records their names in the prompt and
  sends no binary data.

## Persistence and migration

The existing `conversations` and `messages` tables are reused. No table is
duplicated. Migration `20261215000014_chat_state.sql` adds:

- `conversations.status` (`active`, `archived`) and `conversations.archived_at`.
- `messages.status` (`pending`, `streaming`, `completed`, `error`, `cancelled`),
  `messages.request_id`, `messages.edited_at` and `messages.error_code`.
- A wider `content` check that allows an empty pending/error answer.
- A partial unique index on `(conversation_id, request_id)`.

Row-level security, grants and policies stay on the tables, so the same
workspace rules apply. The service role is not used.

## Streaming and cancellation

The endpoint `POST /api/v1/conversations/{conversationId}/messages` returns
`text/event-stream` with a standard `ReadableStream`:

- `user-message`: persisted user message (or the existing one on a duplicate).
- `assistant-start`: assistant row created in `pending` state.
- `delta`: incremental text chunks.
- `done`: final assistant message and conversation.
- `error`: safe error, assistant message and conversation.

`apps/web` reads the stream with `Response.body.getReader()` and
`TextDecoder`. No Vercel-specific streaming API is used. The client cancels by
aborting its `fetch` with an `AbortController`. The request signal aborts the
provider request; the server stores the partial content with status `cancelled`.
If the connection drops or the server restarts, the next load marks `pending`
or `streaming` rows as `error` with code `interrupted`, so the user can retry.

## API routes

| Route                                                         | Methods                  | Permission                 |
| ------------------------------------------------------------- | ------------------------ | -------------------------- |
| `/api/v1/conversations`                                       | `GET`, `POST`            | `chat:read` / `chat:write` |
| `/api/v1/conversations/{conversationId}`                      | `GET`, `PATCH`, `DELETE` | `chat:read` / `chat:write` |
| `/api/v1/conversations/{conversationId}/messages`             | `POST` (SSE)             | `chat:write`               |
| `/api/v1/conversations/{conversationId}/messages/{messageId}` | `PATCH`, `DELETE`        | `chat:write`               |

Every handler checks the session, the permission and the workspace role. A
viewer may read; an owner or editor may write.

## Interface

`apps/web/src/features/chat/chat-workspace.tsx` renders the unified experience:
history, new conversation, conversation view, mode/provider/model selectors,
project/application links, streaming indicators, error banner, retry, edit and
delete for user messages, and cancel while streaming. The layout is a two-column
grid on desktop; on small screens the history becomes a drawer. There are no
extra panels beyond the conversation header and links.

## Cloudflare readiness

- Business logic is in `packages/chat`, with no `next/*` or hosting import.
- Streaming uses `Request`, `Response`, `ReadableStream` and `AbortController`.
- Provider keys stay on the server; the browser receives only provider and
  model names with their configured status.
- Supabase access uses the request-scoped session client.
- No hosting adapter (Vinext, OpenNext) is installed in this phase.

## Tests

- `tests/unit/ai-engine-streaming.test.ts`: SSE deltas, completion, errors and
  abort.
- `tests/unit/chat-context.test.ts`: modes, project context, budget trimming,
  failed-message filtering and attachment placeholder.
- `tests/integration/chat.test.ts`: conversations lifecycle, RLS, streaming
  turns, cross-session context, provider/model switch history, dedupe, edits,
  cancellation with partial persistence, provider errors, in-place retry and
  interrupted-message recovery.

## Known limitations

- A live answer needs a configured provider key in `.env.local`. Without one,
  chat shows the typed `unconfigured` error.
- Model preferences are per message metadata and the interface selection; there
  is no separate saved preference screen yet.
- Attachments are placeholders until the multimodal phase (Phase 10).
- Background retries and long-running jobs still belong to future phases.
