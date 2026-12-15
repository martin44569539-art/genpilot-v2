import type { DatabaseClient, Row } from "./client";
import type { DatabaseResult } from "./errors";
import {
  readJsonObject,
  readNullableString,
  readString,
  readTimestamp,
  selectMany,
} from "./support";
import type { AuditEvent, JsonObject } from "../types/entities";

function toAuditEvent(row: Row): AuditEvent {
  return {
    id: readString(row, "id"),
    workspaceId: readNullableString(row, "workspace_id"),
    actorId: readNullableString(row, "actor_id"),
    action: readString(row, "action"),
    entityType: readString(row, "entity_type"),
    entityId: readNullableString(row, "entity_id"),
    metadata: readJsonObject(row, "metadata"),
    createdAt: readTimestamp(row, "created_at"),
  };
}

export type RecordAuditEventInput = {
  workspaceId?: string | null;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: JsonObject;
};

/** Append-only: the table has no update or delete policy. */
export async function recordAuditEvent(
  client: DatabaseClient,
  input: RecordAuditEventInput,
): Promise<DatabaseResult<AuditEvent>> {
  const result = await client.insert("audit_events", {
    workspace_id: input.workspaceId ?? null,
    actor_id: input.actorId ?? null,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    metadata: input.metadata ?? {},
  });
  if (!result.ok) return result;
  return { ok: true, data: toAuditEvent(result.data) };
}

export async function listAuditEvents(
  client: DatabaseClient,
  workspaceId: string,
  limit = 50,
): Promise<DatabaseResult<AuditEvent[]>> {
  return selectMany(
    client,
    "audit_events",
    {
      match: { workspace_id: workspaceId },
      orderBy: { column: "created_at", ascending: false },
      limit,
    },
    toAuditEvent,
  );
}
