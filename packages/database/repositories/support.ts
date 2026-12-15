import type { DatabaseClient, Filter, Row, SelectOptions } from "./client";
import { databaseFailure, type DatabaseResult } from "./errors";
import type { JsonObject, JsonValue } from "../types/entities";
import type { TableName } from "../schema/tables";

export function readString(row: Row, column: string): string {
  const value = row[column];
  if (typeof value !== "string") throw new Error(`Expected column ${column} to be a string`);
  return value;
}

export function readNullableString(row: Row, column: string): string | null {
  const value = row[column];
  if (value === null || value === undefined) return null;
  if (typeof value !== "string")
    throw new Error(`Expected column ${column} to be a string or null`);
  return value;
}

export function readNumber(row: Row, column: string): number {
  const value = row[column];
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) {
    return Number(value);
  }
  throw new Error(`Expected column ${column} to be a number`);
}

export function readBoolean(row: Row, column: string): boolean {
  const value = row[column];
  if (typeof value === "boolean") return value;
  throw new Error(`Expected column ${column} to be a boolean`);
}

export function readTimestamp(row: Row, column: string): string {
  const value = row[column];
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  throw new Error(`Expected column ${column} to be a timestamp`);
}

export function readNullableTimestamp(row: Row, column: string): string | null {
  const value = row[column];
  if (value === null || value === undefined) return null;
  return readTimestamp(row, column);
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readJsonObject(row: Row, column: string): JsonObject {
  const value = row[column];
  if (isJsonObject(value)) return value;
  if (typeof value === "string") {
    const parsed: unknown = JSON.parse(value);
    if (isJsonObject(parsed)) return parsed;
  }
  throw new Error(`Expected column ${column} to be a JSON object`);
}

export function readJsonValue(row: Row, column: string): JsonValue {
  const value = row[column];
  if (value === undefined) throw new Error(`Expected column ${column} to be a JSON value`);
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean" || value === null) return value;
  if (Array.isArray(value)) return value as JsonValue[];
  if (isJsonObject(value)) return value;
  throw new Error(`Expected column ${column} to be a JSON value`);
}

export function mapRows<T>(rows: Row[], map: (row: Row) => T): T[] {
  return rows.map(map);
}

export function firstMapped<T>(rows: Row[], map: (row: Row) => T): T | null {
  const first = rows[0];
  return first ? map(first) : null;
}

/** Removes undefined entries so a partial patch never sends `undefined` to the database. */
export function compact(values: Record<string, unknown>): Row {
  const result: Row = {};
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) result[key] = value;
  }
  return result;
}

export async function selectOne<T>(
  client: DatabaseClient,
  table: TableName,
  id: string,
  map: (row: Row) => T,
): Promise<DatabaseResult<T | null>> {
  const result = await client.select(table, { match: { id } });
  if (!result.ok) return result;
  return { ok: true, data: firstMapped(result.data, map) };
}

export async function selectMany<T>(
  client: DatabaseClient,
  table: TableName,
  options: SelectOptions | undefined,
  map: (row: Row) => T,
): Promise<DatabaseResult<T[]>> {
  const result = await client.select(table, options);
  if (!result.ok) return result;
  return { ok: true, data: mapRows(result.data, map) };
}

export async function updateRow<T>(
  client: DatabaseClient,
  table: TableName,
  match: Filter,
  values: Row,
  map: (row: Row) => T,
): Promise<DatabaseResult<T>> {
  if (Object.keys(values).length === 0) {
    const current = await client.select(table, { match });
    if (!current.ok) return current;
    const row = firstMapped(current.data, map);
    if (!row) return databaseFailure("not_found");
    return { ok: true, data: row };
  }
  const result = await client.update(table, match, values);
  if (!result.ok) return result;
  const row = firstMapped(result.data, map);
  if (!row) return databaseFailure("not_found");
  return { ok: true, data: row };
}

export async function deleteRow(
  client: DatabaseClient,
  table: TableName,
  match: Filter,
): Promise<DatabaseResult<boolean>> {
  const result = await client.delete(table, match);
  if (!result.ok) return result;
  return { ok: true, data: result.data.count > 0 };
}
