import { describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import {
  MIGRATIONS,
  POLICY_MATRIX,
  RELATIONS,
  SEED_FILE,
  TABLE_NAMES,
  type TableName,
  type TablePolicies,
} from "@genpilot/database";
import {
  PRELUDE_SQL,
  createTestDatabase,
  readLocalSeedSql,
  readMigrationFiles,
  readSeedSql,
} from "../helpers/database";

type TableRow = { table_name: string };
type RelationRow = {
  table_name: string;
  column_name: string;
  references_schema: string;
  references_table: string;
  references_column: string;
  delete_rule: string;
  is_nullable: string;
};
type PolicyRow = { table_name: string; command: string };

const COMMANDS: Record<string, keyof TablePolicies> = {
  r: "select",
  a: "insert",
  w: "update",
  d: "delete",
};

const DELETE_RULES: Record<string, "cascade" | "set null" | "restrict"> = {
  CASCADE: "cascade",
  "SET NULL": "set null",
  RESTRICT: "restrict",
};

async function publicTables(db: PGlite): Promise<string[]> {
  const result = await db.query<TableRow>(
    "select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name",
  );
  return result.rows.map((row) => row.table_name);
}

describe("migration files", () => {
  it("match the manifest exactly", () => {
    const files = readMigrationFiles().map((migration) => migration.file);
    expect(files).toEqual(MIGRATIONS.map((migration) => migration.file));
  });

  it("each migration creates only the tables of its own domain", async () => {
    const db = new PGlite();
    await db.exec(PRELUDE_SQL);

    for (const migration of MIGRATIONS) {
      const migrationFiles = readMigrationFiles();
      const file = migrationFiles.find((entry) => entry.file === migration.file);
      expect(file).toBeTruthy();
      const before = new Set(await publicTables(db));
      if (file) await db.exec(file.sql);
      const after = await publicTables(db);
      const added = after.filter((table) => !before.has(table)).sort();
      expect(added, migration.file).toEqual([...migration.tables].sort());
    }

    await db.close();
  });
});

describe("schema on Postgres", () => {
  it("creates exactly the catalogued tables with row-level security on", async () => {
    const db = await createTestDatabase();
    const rows = await db.query<{ table_name: string; relrowsecurity: boolean }>(
      `select c.relname as table_name, c.relrowsecurity
       from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r'
       order by c.relname`,
    );

    expect(rows.map((row) => row.table_name)).toEqual([...TABLE_NAMES].sort());
    expect(rows.every((row) => row.relrowsecurity)).toBe(true);

    await db.close();
  });

  it("matches the declared foreign keys, including delete rules and nullability", async () => {
    const db = await createTestDatabase();
    const rows = await db.query<RelationRow>(
      `select
         tc.table_name,
         kcu.column_name,
         ccu.table_schema as references_schema,
         ccu.table_name as references_table,
         ccu.column_name as references_column,
         rc.delete_rule,
         col.is_nullable
       from information_schema.table_constraints tc
       join information_schema.key_column_usage kcu
         on kcu.constraint_name = tc.constraint_name
        and kcu.constraint_schema = tc.constraint_schema
       join information_schema.constraint_column_usage ccu
         on ccu.constraint_name = tc.constraint_name
        and ccu.constraint_schema = tc.constraint_schema
       join information_schema.referential_constraints rc
         on rc.constraint_name = tc.constraint_name
        and rc.constraint_schema = tc.constraint_schema
       join information_schema.columns col
         on col.table_schema = tc.table_schema
        and col.table_name = tc.table_name
        and col.column_name = kcu.column_name
       where tc.constraint_type = 'FOREIGN KEY' and tc.table_schema = 'public'
       order by tc.table_name, kcu.column_name`,
    );

    const actual = rows
      .map((row) => {
        const target =
          row.references_schema === "public"
            ? row.references_table
            : `${row.references_schema}.${row.references_table}`;
        const rule = DELETE_RULES[row.delete_rule] ?? row.delete_rule.toLowerCase();
        return `${row.table_name}.${row.column_name}->${target}.${row.references_column}:${rule}:${row.is_nullable === "YES" ? "nullable" : "required"}`;
      })
      .sort();

    const declared = RELATIONS.map(
      (relation) =>
        `${relation.table}.${relation.column}->${relation.referencesTable}.${relation.referencesColumn}:${relation.onDelete}:${relation.nullable ? "nullable" : "required"}`,
    ).sort();

    expect(actual).toEqual(declared);

    await db.close();
  });

  it("has a policy for every operation the matrix allows, and none where it says none", async () => {
    const db = await createTestDatabase();
    const rows = await db.query<PolicyRow>(
      `select c.relname as table_name, p.polcmd as command
       from pg_policy p
       join pg_class c on c.oid = p.polrelid
       join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and p.polpermissive`,
    );

    for (const table of TABLE_NAMES) {
      for (const operation of ["select", "insert", "update", "delete"] as const) {
        const expected = POLICY_MATRIX[table as TableName][operation] !== "none";
        const found = rows.some(
          (row) => row.table_name === table && COMMANDS[row.command] === operation,
        );
        expect(found, `${table} ${operation}`).toBe(expected);
      }
    }

    await db.close();
  });

  it("protects storage.objects with member and writer policies", async () => {
    const db = await createTestDatabase();
    const rows = await db.query<PolicyRow>(
      `select c.relname as table_name, p.polcmd as command
       from pg_policy p
       join pg_class c on c.oid = p.polrelid
       join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'storage' and c.relname = 'objects'`,
    );
    const commands = new Set(rows.map((row) => COMMANDS[row.command]));
    expect(commands).toEqual(new Set(["select", "insert", "update", "delete"]));

    const buckets = await db.query<{ id: string; public: boolean }>(
      "select id, public from storage.buckets order by id",
    );
    expect(buckets.map((bucket) => bucket.id)).toEqual(["artifacts", "attachments", "library"]);
    expect(buckets.every((bucket) => bucket.public === false)).toBe(true);

    await db.close();
  });
});

describe("seed", () => {
  it("skips without local opt-in, with two auth users, and loads demo data for one user", async () => {
    const db = await createTestDatabase();
    const seed = readSeedSql();
    const optIn = readLocalSeedSql();
    expect(SEED_FILE).toBe("supabase/seed/seed.sql");
    const userId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const secondId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

    await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [
      userId,
      "owner@test.local",
      JSON.stringify({ display_name: "Owner" }),
    ]);

    await db.db.exec(seed);
    const skipped = await db.query<{ count: string }>(
      "select count(*)::text as count from public.workspaces",
    );
    expect(skipped[0]?.count).toBe("0");

    await db.db.exec(optIn);
    await db.query("insert into auth.users (id, email) values ($1, $2)", [
      secondId,
      "other@test.local",
    ]);
    await db.db.exec(seed);
    const twoUsers = await db.query<{ count: string }>(
      "select count(*)::text as count from public.workspaces",
    );
    expect(twoUsers[0]?.count).toBe("0");

    await db.query("delete from auth.users where id = $1", [secondId]);
    await db.db.exec(seed);
    const before = await db.query<{ count: string }>(
      "select count(*)::text as count from public.projects",
    );
    await db.db.exec(seed);
    const after = await db.query<{ count: string }>(
      "select count(*)::text as count from public.projects",
    );
    expect(after).toEqual(before);

    const profile = await db.query<{ role: string; email: string }>(
      "select role, email from public.profiles where id = $1",
      [userId],
    );
    expect(profile[0]).toMatchObject({ role: "member", email: "owner@test.local" });

    const operators = await db.query<{ count: string }>(
      "select count(*)::text as count from public.operators",
    );
    expect(operators[0]?.count).toBe("0");

    const member = await db.query<{ role: string }>(
      "select role from public.workspace_members where workspace_id = '33333333-3333-4333-8333-333333333333' and user_id = $1",
      [userId],
    );
    expect(member[0]?.role).toBe("owner");

    const tables = [
      "profiles",
      "workspaces",
      "workspace_members",
      "projects",
      "applications",
      "configurations",
      "library_items",
      "conversations",
      "messages",
    ];
    for (const table of tables) {
      const result = await db.query<{ count: string }>(
        `select count(*)::text as count from public.${table}`,
      );
      expect(Number(result[0]?.count ?? 0), table).toBeGreaterThan(0);
    }

    await db.close();
  });

  it("skips a single auth user without email", async () => {
    const db = await createTestDatabase();
    const userId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
    await db.db.exec("alter table auth.users disable trigger on_auth_user_created");
    await db.query("insert into auth.users (id) values ($1)", [userId]);
    await db.db.exec("alter table auth.users enable trigger on_auth_user_created");

    await db.db.exec(readLocalSeedSql());
    await db.db.exec(readSeedSql());

    const workspaces = await db.query<{ count: string }>(
      "select count(*)::text as count from public.workspaces",
    );
    expect(workspaces[0]?.count).toBe("0");

    const profiles = await db.query<{ count: string }>(
      "select count(*)::text as count from public.profiles",
    );
    expect(profiles[0]?.count).toBe("0");

    await db.close();
  });

  it("keeps the role of an existing profile and never creates an operator grant", async () => {
    const db = await createTestDatabase();
    const userId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    await db.query("insert into auth.users (id, email) values ($1, $2)", [
      userId,
      "operator@test.local",
    ]);
    await db.query("update public.profiles set role = 'operator' where id = $1", [userId]);

    await db.db.exec(readLocalSeedSql());
    await db.db.exec(readSeedSql());

    const profile = await db.query<{ role: string }>(
      "select role from public.profiles where id = $1",
      [userId],
    );
    expect(profile[0]?.role).toBe("operator");

    const operators = await db.query<{ count: string }>(
      "select count(*)::text as count from public.operators",
    );
    expect(operators[0]?.count).toBe("0");

    await db.close();
  });
});
