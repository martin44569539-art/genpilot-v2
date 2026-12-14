# Security

Who may use GenPilot, and what each account may do. The module that owns these
rules is `packages/security`; the app applies them. Boundaries and imports are
in [module-boundaries.md](./module-boundaries.md).

## The shape

```text
apps/web (proxy.ts, layouts, actions, /api/v1)
  -> @genpilot/security   authentication, authorization, sessions, permissions,
                          validation, secrets, audit
  -> Supabase Auth        one provider, behind the AuthGateway port
```

`packages/security` has no network call, no `next/*` import and no provider
import. Its rules run in a test, in the app and in a worker with the same result.

## Modules

| Folder            | Owns                                                                |
| ----------------- | ------------------------------------------------------------------- |
| `authentication/` | `AuthGateway` port, sign-in, sign-out, recovery, password change    |
| `authorization/`  | `authorize(user, permission)`, the operator allowlist               |
| `sessions/`       | Session shape, cookie names, route list, redirects, the guard       |
| `permissions/`    | The permission catalog and the role to permission map               |
| `validation/`     | Input rules for every authentication form. Codes, not messages      |
| `secrets/`        | Secret names, public-secret detection, redaction                    |
| `audit/`          | The audit event shape and a recorder whose sink cannot break a call |

## Who may enter

- Only an address in `OPERATOR_EMAILS` may sign in. It is the private operator
  account. An empty list signs nobody in.
- The allowlist is checked after Supabase accepts the credentials. A stranger
  with a valid Supabase account is signed out at once and gets `not_operator`.
- Self sign-up is closed in the Supabase project settings. A new operator is
  added by an administrator, never by a form.
- The app reads the session on the server and compares the address again, so a
  stale cookie is not enough.

## Request flow

```text
1. proxy.ts            decides: allow, redirect to /login, or 401 for /api/v1
2. (app) layout        requireSessionUser(): no verified operator, no render
3. page or handler     authorize(user, permission)
4. server action       validates, then calls the security service
5. security service    validates, calls AuthGateway, then audit
```

The proxy is the first barrier, not the only one. Every private page also calls
`requireSessionUser()`, and every private handler calls `requirePermission()`.
Two independent checks must both pass.

## Public surface

| Route            | Kind          | Why                                   |
| ---------------- | ------------- | ------------------------------------- |
| `/login`         | Page          | The only way in                       |
| `/recuperar`     | Page          | Starts password recovery              |
| `/restablecer`   | Page          | Sets a new password after the link    |
| `/auth/callback` | Route handler | Exchanges the recovery code           |
| `/api/v1/health` | Route handler | Liveness. It returns no personal data |

Everything else needs a session. `tests/integration/security-route-coverage.test.ts`
reads the App Router tree and fails when a route is missing from this table, or
when a protected route would answer an anonymous caller.

## Permissions

| Role       | Permissions                                                                |
| ---------- | -------------------------------------------------------------------------- |
| `owner`    | `chat:read`, `chat:write`, `settings:read`, `settings:write`, `audit:read` |
| `operator` | `chat:read`, `chat:write`, `settings:read`                                 |
| `viewer`   | `chat:read`                                                                |

A page asks `permissionForRoute(pathname)`; a handler asks for a permission
directly. A missing session gives `unauthenticated` (401). A session without the
permission gives `forbidden` (403).

## Sessions

- Supabase stores the session in `sb-<project-ref>-auth-token` cookies,
  `HttpOnly`, `SameSite=Lax`, `Secure` in production.
- The proxy refreshes the token on every request with `getUser()` and copies the
  refreshed cookies to both the request and the response.
- A provider outage is treated as "no session". It never opens a route.
- `sanitizeRedirectPath` accepts a relative path only, so `?next=` cannot send
  the browser to another site.

## Credentials

- `NEXT_PUBLIC_*` reaches the browser. A secret name with that prefix is a bug.
- `SUPABASE_SERVICE_ROLE_KEY` is server only. No client module reads it.
  `checkServiceRoleKey()` accepts the new `sb_secret_` form and the legacy JWT
  whose payload says `role: service_role`. A placeholder, a publishable key or a
  truncated paste gives a reason code. `instrumentation.ts` throws on it in
  production and warns in development.
- `instrumentation.ts` runs at startup and throws when a public secret exists,
  or when production has no Supabase values and no operator.
- `pnpm check:secrets` scans every source file for a public secret name, a
  committed key-like literal and a client module that reads a server secret.
- Log lines carry a masked address (`m***@example.com`), never a token.

## Audit

`createAuditRecorder()` records sign-in, failed sign-in, sign-out, recovery,
password change and denied access. The event holds the action, the outcome, the
time, a masked address and a reason code. A sink that throws does not break the
request.

## How the condition was checked

| Claim                                   | Check                                                                 |
| --------------------------------------- | --------------------------------------------------------------------- |
| An anonymous visitor cannot open a page | `security-route-coverage.test.ts`, `security-session-routing.test.ts` |
| An anonymous API call gets 401          | `security-session-routing.test.ts`, `security-route-coverage.test.ts` |
| A stranger cannot sign in               | `security-authentication.test.ts`                                     |
| A stranger's session is closed          | `security-authentication.test.ts`                                     |
| A viewer cannot write                   | `security-permissions.test.ts`                                        |
| No private route is missing from guard  | `security-route-coverage.test.ts` (reads the router)                  |
| A redirect cannot leave the site        | `security-session-routing.test.ts`                                    |
| No secret is public                     | `security-secrets.test.ts`, `pnpm check:secrets`                      |

A live sign-in against Supabase needs a project with the operator user and the
values in `.env.local`. Until those exist, the app stays closed: every private
route redirects to `/login` and the form says what is missing.
