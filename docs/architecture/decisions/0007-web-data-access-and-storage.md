# 0007 — Web data access and storage through the session client

- Status: accepted
- Date: 2026-12-16

## Context

Phase 6 added the repositories and the Supabase adapter `DatabaseClient`, but
no page or action used them. The app could sign in, and nothing else proved
that the repositories and the private buckets work with a real session.

## Decision

The app reaches data only through one request helper,
`createRequestDatabase()` in `apps/web/src/lib/supabase/database.ts`. It wraps
the session-scoped server client (anon key and the user cookie) into the
`DatabaseClient` port. Pages and server actions call repository functions from
`@genpilot/database` with that client; no SQL or table query lives in the app.

File work lives in `apps/web/src/lib/supabase/storage-gateway.ts`. It uses the
same session client, validates size, MIME type and file name at the edge, and
builds object paths with the helpers of `@genpilot/database/storage`. Uploads
go to the private `library` bucket under
`<workspaceId>/library/uploads/<fileName>`. Downloads use short-lived signed
URLs (60 seconds) created on the server. Object ids are never trusted from the
browser.

The first consumer is the private page `/datos`. It lists workspaces, projects,
applications, conversations and library files, and has forms to create the
first four and upload a file. Server Actions enforce the session, the
`chat:write` permission and the input rules before the write, as
[data-flow.md](../data-flow.md) requires. The page revalidates itself after a
write. The proxy and `requireSessionUser` protect it like every other private
page.

The Server Actions body limit is 10 MB, the same limit as the `library` bucket,
so a valid upload is not rejected before the action runs.

## Consequences

- Real data reads and writes are verifiable in the browser with a real
  session; the service role key is not used.
- The chat shell stays a visual preview: `/datos` does not add AI calls, a
  builder or deploys.
- A later phase that adds project screens reuses `createRequestDatabase` and
  the storage gateway instead of new adapters.
