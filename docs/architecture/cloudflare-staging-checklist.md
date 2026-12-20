# Cloudflare staging — acceptance checklist

Status: controlled staging only. This checklist supersedes the historical "missing checklist" blocker recorded before the OpenNext staging workflow was added. It does not authorize production changes.

## Scope and safety

- Target Worker: `genpilot-web-staging` on the account's `workers.dev` hostname.
- Supabase target: staging project `mqvcbbmgeuzyyzldqqkf` only.
- Keep Vercel and production unchanged until all staging gates, rollback and operator acceptance pass.
- Never paste API tokens, service-role keys, session cookies or generated secret values into logs, issues or this checklist.
- Do not run destructive SQL, clear buckets, reset schemas or modify production DNS as part of these tests.

## Gate A — deployment and unauthenticated HTTP

Record date, commit SHA, workflow run URLs, Worker version ID and HTTP status for each check.

1. Confirm the Cloudflare staging build workflow passes all of: formatting, lint, typecheck, test suite, Next.js build and OpenNext bundle.
2. Confirm the staging deploy workflow passes and reports the expected Worker name and workers.dev URL.
3. Health endpoint:

   ```sh
   curl --fail-with-body --silent --show-error \
     https://genpilot-web-staging.martin44569539.workers.dev/api/v1/health
   ```

   Expected JSON: `data.status = "ok"` and `data.service = "genpilot-web"`.

4. Login page:

   ```sh
   curl --fail-with-body --silent --show-error -I \
     https://genpilot-web-staging.martin44569539.workers.dev/login
   ```

   Expected: HTTP 200 and the private operator login page.

5. Protected current-user endpoint without a session:

   ```sh
   curl --silent --show-error -i \
     https://genpilot-web-staging.martin44569539.workers.dev/api/v1/me
   ```

   Expected: HTTP 401. This is a successful unauthenticated-access denial, not a login failure.

6. Protected chat without a session must redirect to login or return the app's documented unauthenticated response. It must not reveal workspace or conversation data.

Gate A passes only when steps 1–6 have recorded evidence. A passing build alone is not a pass for the authenticated product.

## Gate B — authenticated staging smoke test

Run manually in a private browser session using only the authorized staging operator account. Never put credentials in CI logs.

- [ ] Sign in; confirm the browser returns to the staging app and the session survives a refresh.
- [ ] Open `/api/v1/me`; confirm the current operator is returned without exposing secrets.
- [ ] Create a new conversation, send a short prompt, receive SSE deltas and a completed assistant message.
- [ ] Refresh and reopen that conversation; confirm message history is persisted.
- [ ] Edit, retry, cancel and delete a test message; verify the final state after refresh.
- [ ] Upload a harmless small text file; confirm attachment metadata and private Storage object are retrievable by the same workspace.
- [ ] Confirm another workspace/user cannot read the conversation, attachment or artifact (use a separately authorized test identity only if one exists).
- [ ] Confirm provider selection works only for providers configured in the staging environment.
- [ ] Confirm no production project, bucket, hostname or secret is referenced.

Do not mark Builder/agent functionality as passed until the corresponding web route exists and performs a real build. Current builder code has deterministic template generation; it is not yet a full AI code-generation flow.

## Gate C — runtime, agents and MCP

These tests are blocked until the runtime has durable storage and Cloudflare-compatible execution adapters.

- [ ] Process/build execution does not depend on Node child processes inside the Worker request runtime.
- [ ] Build queue and process status survive Worker isolate restarts.
- [ ] Visitor sessions and usage limits are persisted and enforced across isolates.
- [ ] Secrets are encrypted with a configured key, stored durably, and scoped to one application/agent.
- [ ] MCP uses a real supported transport; tool calls enforce both connection and agent allowlists, schema validation and approval mode.
- [ ] Agent history and saved instructions are included in each turn; tool execution is part of the controlled agent loop.
- [ ] Cross-application isolation tests pass.

## Gate D — rollback rehearsal

- [ ] Record the currently active staging Worker version ID.
- [ ] Deploy a known-good candidate version to staging.
- [ ] Verify health, login, chat and the Gate B smoke tests.
- [ ] Roll back staging to the recorded known-good version using the documented Cloudflare deployment mechanism.
- [ ] Verify the prior version serves traffic and health returns OK.
- [ ] Record rollback duration and any KV/cache consistency delay.
- [ ] Confirm no production Worker, DNS record or Vercel deployment changed.

## Production cutover decision

Production cutover is NOT authorized by this checklist. It requires all gates above, a successful staging rollback rehearsal, a separate explicit operator approval, a reviewed backup/recovery plan, and a documented Vercel fallback. Keep Vercel as the production path until then.
