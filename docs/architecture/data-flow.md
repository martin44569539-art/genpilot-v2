# Data flow

This file defines how data moves between modules and how it is shaped on the
way. The rule that keeps modules apart is in
[dependency-rules.md](./dependency-rules.md).

## Paths

| Path              | Use for                                      | Example                          |
| ----------------- | -------------------------------------------- | -------------------------------- |
| Server component  | Read data for a page render                  | A project page reads its project |
| Server action     | A user change from a form                    | Rename a project                 |
| `/api/v1` handler | Clients other than the app, or long requests | A job status poll                |
| Service process   | Work that outlives a request                 | Generate files, send mail        |

The app prefers a server component or a server action. An HTTP handler exists
when something outside the app must call in, or when the work needs its own
process.

## A write, step by step

```text
1. Browser form -> server action in apps/web
2. Action validates the input with a schema from packages/shared
3. Action checks the session and the owner of the record
4. Action calls the data layer (Supabase client, server only)
5. Database returns rows
6. Action returns a typed result: { ok: true, data } or { ok: false, error }
7. Page revalidates and renders with packages/ui
```

Rules for each step:

1. **Validate at the edge.** Every external value (form field, query string,
   JSON body, webhook payload) is parsed with a schema before it is used. A
   value that fails validation never reaches the data layer.
2. **Authorize after validation, before the write.** The session and the record
   owner are checked in the same function that writes.
3. **Shape in one place.** The row-to-domain mapping lives next to the data
   layer, not in components. The app passes domain objects to `packages/ui`.
4. **Return a result, do not throw for control flow.** Expected failures
   (missing record, invalid input, conflict) return a typed result. A thrown
   error means a bug or an infrastructure failure.
5. **Serialize once at the boundary.** Server components and actions pass
   plain data. No class instances, no functions, no database clients.

## A read, step by step

```text
1. Route params -> validated with a schema from packages/shared
2. Session read on the server
3. Query with the server Supabase client
4. Rows -> domain objects in the data layer
5. Domain objects -> packages/ui props
6. Server-rendered HTML -> browser
```

## Where secrets live

| Value                | Where it may appear                                   |
| -------------------- | ----------------------------------------------------- |
| `NEXT_PUBLIC_*`      | Browser and server. Public by definition              |
| Anon key             | Browser and server. Protected by row-level policies   |
| Service role key     | Server only. Never in a client bundle, never in a log |
| Third-party API keys | Server only, read through `packages/config`           |

A value that must stay secret is read with `loadEnv()` on the server. It is
never put in a component prop or in a `NEXT_PUBLIC_` variable.

## Errors across modules

```text
Database error  -> data layer maps to a domain error code
Domain error    -> action returns { ok: false, error: { code, message } }
HTTP handler    -> same error mapped to the error envelope and status code
```

- Error codes are stable strings in `packages/shared`, for example
  `project_not_found`. They do not change when a message changes.
- Messages are written for the user, in the product language. They contain no
  SQL, no stack trace and no internal path.
- A caught error is logged once, on the server, with a request id. It is not
  logged and re-thrown at every layer.
- The browser never receives a raw database or provider error.

## Boundaries of trust

```text
Browser   --untrusted-->  apps/web  --trusted-->  Supabase
```

- Everything from the browser is untrusted: params, headers, cookies, bodies.
- Row-level policies are the last guard. The app also checks ownership, so a
  missing policy does not become a data leak.
- A service trusts its own inputs only after the same validation.
