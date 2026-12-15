import type { TableName } from "../schema/tables";
import type { DatabaseResult } from "./errors";

/** A raw database row, keyed by column name. */
export type Row = Record<string, unknown>;

export type FilterValue = string | number | boolean | null;

export type Filter = Record<string, FilterValue>;

export type OrderBy = { column: string; ascending?: boolean };

export type SelectOptions = {
  match?: Filter;
  orderBy?: OrderBy;
  limit?: number;
};

export type UpsertOptions = {
  /** Comma-separated unique columns, for example `application_id,environment,key`. */
  onConflict: string;
};

/**
 * The data port. The app implements it with the session-scoped Supabase client
 * (so row-level policies apply); the tests implement it with Postgres in memory.
 */
export type DatabaseClient = {
  select(table: TableName, options?: SelectOptions): Promise<DatabaseResult<Row[]>>;
  insert(table: TableName, values: Row): Promise<DatabaseResult<Row>>;
  upsert(table: TableName, values: Row, options: UpsertOptions): Promise<DatabaseResult<Row>>;
  update(table: TableName, match: Filter, values: Row): Promise<DatabaseResult<Row[]>>;
  delete(table: TableName, match: Filter): Promise<DatabaseResult<{ count: number }>>;
};
