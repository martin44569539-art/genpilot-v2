import type { DatabaseClient, Row, UpsertOptions } from "./client";
import type { DatabaseResult } from "./errors";
import {
  readBoolean,
  readNullableTimestamp,
  readString,
  readTimestamp,
  selectMany,
  selectOne,
  updateRow,
} from "./support";
import type { Operator, Profile } from "../types/entities";

function toProfile(row: Row): Profile {
  return {
    id: readString(row, "id"),
    email: readString(row, "email"),
    displayName: readString(row, "display_name"),
    role: readString(row, "role") as Profile["role"],
    createdAt: readTimestamp(row, "created_at"),
    updatedAt: readTimestamp(row, "updated_at"),
  };
}

function toOperator(row: Row): Operator {
  return {
    userId: readString(row, "user_id"),
    email: readString(row, "email"),
    active: readBoolean(row, "active"),
    grantedAt: readTimestamp(row, "granted_at"),
    revokedAt: readNullableTimestamp(row, "revoked_at"),
  };
}

const OPERATOR_UPSERT: UpsertOptions = { onConflict: "user_id" };

export async function getProfile(
  client: DatabaseClient,
  userId: string,
): Promise<DatabaseResult<Profile | null>> {
  return selectOne(client, "profiles", userId, toProfile);
}

/** A user may change only their display name; the column grant enforces it. */
export async function updateProfile(
  client: DatabaseClient,
  userId: string,
  input: { displayName: string },
): Promise<DatabaseResult<Profile>> {
  return updateRow(
    client,
    "profiles",
    { id: userId },
    { display_name: input.displayName },
    toProfile,
  );
}

export async function listOperators(client: DatabaseClient): Promise<DatabaseResult<Operator[]>> {
  return selectMany(
    client,
    "operators",
    { orderBy: { column: "granted_at", ascending: true } },
    toOperator,
  );
}

/** Used by the service role to grant or revoke an operator. */
export async function upsertOperator(
  client: DatabaseClient,
  input: { userId: string; email: string; active?: boolean; revokedAt?: string | null },
): Promise<DatabaseResult<Operator>> {
  const result = await client.upsert(
    "operators",
    {
      user_id: input.userId,
      email: input.email.toLowerCase(),
      active: input.active ?? true,
      revoked_at: input.revokedAt ?? null,
    },
    OPERATOR_UPSERT,
  );
  if (!result.ok) return result;
  return { ok: true, data: toOperator(result.data) };
}
