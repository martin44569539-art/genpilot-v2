# API conventions

These rules apply to every HTTP surface: the app's `/api/v1` handlers now, and
the services later. The data rules are in [data-flow.md](./data-flow.md).

## Shape of a route

```text
https://<host>/api/v1/<resource>[/<id>][/<sub-resource>]
```

- One version segment, `v1`, after `/api/`. The version is part of the URL, not
  a header.
- Resources are plural nouns in kebab-case: `/api/v1/projects`,
  `/api/v1/api-keys`.
- Path parameters are ids in kebab-case: `/api/v1/projects/{projectId}`.
- No verbs in paths. Use the method. For an action that is not a resource, use
  a sub-resource: `POST /api/v1/projects/{projectId}/runs`.

## Methods

| Method   | Meaning                    | Success                                   |
| -------- | -------------------------- | ----------------------------------------- |
| `GET`    | Read. No side effects      | `200`                                     |
| `POST`   | Create, or start an action | `201` with `Location`, or `202` for a job |
| `PATCH`  | Partial update             | `200`                                     |
| `PUT`    | Full replace               | `200`                                     |
| `DELETE` | Remove or revoke           | `204`                                     |

## Bodies

- JSON only, `Content-Type: application/json`. A body longer than 1 MB is
  rejected.
- Field names are camelCase: `{ "projectId": "...", "createdAt": "..." }`.
- Timestamps are ISO 8601 in UTC: `2026-12-13T22:09:26Z`.
- Ids are opaque strings. A client must not parse them.
- Unknown fields are rejected, not ignored. A client that sends a typo learns
  about it.
- A response never returns more fields than the client needs. No whole-row
  dumps.

## Responses

A single object:

```json
{ "data": { "id": "prj_01", "name": "Example" } }
```

A list:

```json
{
  "data": [{ "id": "prj_01" }],
  "page": { "nextCursor": "c3Ry", "hasMore": true }
}
```

- Lists use cursor pagination. `?limit=` defaults to 20, maximum 100.
  `?cursor=` returns the next page.
- The envelope is always `data`, or `error`, never both.

## Errors

```json
{
  "error": {
    "code": "project_not_found",
    "message": "The project does not exist or you cannot see it.",
    "details": [{ "field": "name", "issue": "too_short" }],
    "requestId": "req_01H..."
  }
}
```

| Code prefix       | Status | Meaning                                     |
| ----------------- | ------ | ------------------------------------------- |
| `invalid_request` | `400`  | The body or query failed validation         |
| `unauthenticated` | `401`  | No session, or an expired one               |
| `forbidden`       | `403`  | A valid session without permission          |
| `not_found`       | `404`  | The record does not exist or is not visible |
| `conflict`        | `409`  | The change clashes with the current state   |
| `rate_limited`    | `429`  | Too many requests. Send `Retry-After`       |
| `internal`        | `500`  | A bug or an outage. No detail leaks out     |

- `code` is a stable string. Clients branch on it, never on `message`.
- `message` is safe to show to the user. It names no table, no column and no
  provider.
- `details` appears only for validation errors.
- `requestId` matches the server log line for that request.

## Versioning

- The URL carries the major version. A breaking change means `/api/v2`, and
  `v1` keeps working until its callers move.
- A change is breaking when it removes a field, changes a type, changes a
  status code for the same input, or makes a required field stricter.
- Additive changes are not breaking: a new optional field, a new enum value the
  client can ignore, a new endpoint.
- Every breaking change is recorded in `docs/architecture/decisions/`.
- Deployed clients must not need a release on the same day as the server.

## Auth

- `Authorization: Bearer <token>` for machine callers.
- The app's own server code uses the session cookie. It does not call its own
  HTTP API when it can call the function directly.
- A handler checks the session first, then the record owner, then the rule.
  Never rely on a hidden URL.

## Contracts in code

Contracts live in `packages/shared` and are shared by the caller and the
handler:

```ts
import type { ApiResult } from "@genpilot/shared";

export type CreateProjectBody = { name: string };
export type ProjectDto = { id: string; name: string; createdAt: string };
```

- A contract type describes the wire format. The domain type may differ.
- Validation schemas sit next to the contract type and are the only accepted
  gate for input.
- A handler's return type is explicit, so a shape change breaks the build
  instead of the client.
