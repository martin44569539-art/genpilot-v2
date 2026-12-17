import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import {
  MIGRATION_DIRECTORY,
  SEED_FILE,
  TABLE_NAMES,
  databaseFailure,
  mapDatabaseErrorCode,
  type DatabaseClient,
  type DatabaseResult,
  type Filter,
  type Row,
  type TableName,
  type UpsertOptions,
} from "@genpilot/database";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export type MigrationFile = { file: string; sql: string };

export function readMigrationFiles(): MigrationFile[] {
  const directory = join(repositoryRoot, MIGRATION_DIRECTORY);
  return readdirSync(directory)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((file) => ({ file, sql: readFileSync(join(directory, file), "utf8") }));
}

export function readMigrationFile(file: string): string {
  return readFileSync(join(repositoryRoot, MIGRATION_DIRECTORY, file), "utf8");
}

export function readSeedSql(): string {
  return readFileSync(join(repositoryRoot, SEED_FILE), "utf8");
}

/**
 * Minimal copy of the Supabase schemas the migrations depend on: `auth.users`
 * and `auth.uid()`, the storage tables and the three API roles. Tests run the
 * real migrations on top of this.
 */
export const PRELUDE_SQL = `
create schema if not exists auth;
create schema if not exists storage;

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create table auth.users (
  instance_id uuid,
  id uuid primary key,
  aud text,
  role text,
  email text,
  encrypted_password text,
  email_confirmed_at timestamptz,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create table storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references storage.buckets (id),
  name text not null,
  owner uuid,
  metadata jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bucket_id, name)
);

alter table storage.objects enable row level security;

create function storage.foldername(name text)
returns text[]
language sql
immutable
as $$
  select (string_to_array(name, '/'))[1:greatest(array_length(string_to_array(name, '/'), 1) - 1, 0)]
$$;

grant usage on schema public, auth, storage to anon, authenticated, service_role;
grant select, insert, update, delete on storage.objects to authenticated;
grant select on storage.buckets to authenticated;
grant all on storage.buckets, storage.objects to service_role;
`;

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/;
const knownTables = new Set<string>(TABLE_NAMES);

function assertTable(table: string): string {
  if (!knownTables.has(table)) throw new Error(`Unknown table: ${table}`);
  return table;
}

function assertIdentifier(name: string): string {
  if (!IDENTIFIER.test(name)) throw new Error(`Unsafe SQL identifier: ${name}`);
  return name;
}

function toParam(value: unknown): unknown {
  if (value !== null && typeof value === "object" && !(value instanceof Date)) {
    return JSON.stringify(value);
  }
  return value;
}

function buildWhere(match: Filter | undefined, params: unknown[]): string {
  if (!match) return "";
  const clauses: string[] = [];
  for (const [column, value] of Object.entries(match)) {
    assertIdentifier(column);
    if (value === null) {
      clauses.push(`"${column}" is null`);
      continue;
    }
    params.push(value);
    clauses.push(`"${column}" = $${params.length}`);
  }
  return clauses.length > 0 ? ` where ${clauses.join(" and ")}` : "";
}

function normalizeRow(row: Record<string, unknown>): Row {
  const result: Row = {};
  for (const [key, value] of Object.entries(row)) {
    result[key] = value instanceof Date ? value.toISOString() : value;
  }
  return result;
}

function errorCodeOf(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

function createClient(db: PGlite): DatabaseClient {
  async function run<T>(action: () => Promise<T>): Promise<DatabaseResult<T>> {
    try {
      return { ok: true, data: await action() };
    } catch (error) {
      return databaseFailure(mapDatabaseErrorCode(errorCodeOf(error)));
    }
  }

  async function rows(sql: string, params: unknown[] = []): Promise<Row[]> {
    const result = await db.query<Record<string, unknown>>(sql, params);
    return result.rows.map(normalizeRow);
  }

  async function insertOne(table: TableName, values: Row, suffix = ""): Promise<Row> {
    const columns = Object.keys(values);
    if (columns.length === 0) {
      throw Object.assign(new Error("No values"), { code: "23502" });
    }
    const params = columns.map((column) => toParam(values[column]));
    const columnList = columns.map((column) => `"${assertIdentifier(column)}"`).join(", ");
    const placeholders = columns.map((_, index) => `$${index + 1}`).join(", ");
    const sql = `insert into public."${assertTable(table)}" (${columnList}) values (${placeholders})${suffix} returning *`;
    const inserted = await rows(sql, params);
    const first = inserted[0];
    if (!first) throw Object.assign(new Error("No row returned"), { code: "PGRST116" });
    return first;
  }

  return {
    select(table, options) {
      return run(async () => {
        const params: unknown[] = [];
        let sql = `select * from public."${assertTable(table)}"`;
        if (options?.match) sql += buildWhere(options.match, params);
        if (options?.orderBy) {
          const direction = options.orderBy.ascending === false ? "desc" : "asc";
          sql += ` order by "${assertIdentifier(options.orderBy.column)}" ${direction}`;
        }
        if (options?.limit !== undefined) {
          sql += ` limit ${Math.max(0, Math.trunc(options.limit))}`;
        }
        return rows(sql, params);
      });
    },

    insert(table, values) {
      return run(() => insertOne(table, values));
    },

    upsert(table, values, options: UpsertOptions) {
      return run(async () => {
        const conflictColumns = options.onConflict
          .split(",")
          .map((column) => assertIdentifier(column.trim()));
        const updateColumns = Object.keys(values).filter(
          (column) => !conflictColumns.includes(column),
        );
        const suffix = updateColumns.length
          ? ` on conflict (${conflictColumns.map((column) => `"${column}"`).join(", ")}) do update set ${updateColumns
              .map(
                (column) =>
                  `"${assertIdentifier(column)}" = excluded."${assertIdentifier(column)}"`,
              )
              .join(", ")}`
          : ` on conflict (${conflictColumns.map((column) => `"${column}"`).join(", ")}) do nothing`;
        return insertOne(table, values, suffix);
      });
    },

    update(table, match, values) {
      return run(async () => {
        const params: unknown[] = [];
        const assignments: string[] = [];
        for (const [column, value] of Object.entries(values)) {
          assertIdentifier(column);
          params.push(toParam(value));
          assignments.push(`"${column}" = $${params.length}`);
        }
        if (assignments.length === 0) return [];
        const sql = `update public."${assertTable(table)}" set ${assignments.join(", ")}${buildWhere(match, params)} returning *`;
        return rows(sql, params);
      });
    },

    delete(table, match) {
      return run(async () => {
        const params: unknown[] = [];
        const sql = `delete from public."${assertTable(table)}"${buildWhere(match, params)} returning *`;
        const deleted = await rows(sql, params);
        return { count: deleted.length };
      });
    },
  };
}

export type TestDatabase = {
  db: PGlite;
  client: DatabaseClient;
  asUser(userId: string): Promise<void>;
  asAnon(): Promise<void>;
  asService(): Promise<void>;
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<T[]>;
  close(): Promise<void>;
};

export type TestDatabaseOptions = {
  seed?: boolean;
};

/** Applies the Supabase prelude, every migration in order and optionally the seed. */
export async function createTestDatabase(options: TestDatabaseOptions = {}): Promise<TestDatabase> {
  const db = new PGlite();
  await db.exec(PRELUDE_SQL);
  for (const migration of readMigrationFiles()) await db.exec(migration.sql);
  if (options.seed) {
    await db.query("select set_config('genpilot.seed', 'local', false)");
    await db.exec(readSeedSql());
  }
  const client = createClient(db);

  async function setRole(role: string, userId: string): Promise<void> {
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [userId]);
    await db.query("select set_config('role', $1, false)", [role]);
  }

  return {
    db,
    client,
    asUser: (userId) => setRole("authenticated", userId),
    asAnon: () => setRole("anon", ""),
    asService: () => setRole("service_role", ""),
    query: async <T extends Record<string, unknown>>(sql: string, params: unknown[] = []) => {
      const result = await db.query<T>(sql, params);
      return result.rows.map((row) => normalizeRow(row) as T);
    },
    close: () => db.close(),
  };
}
