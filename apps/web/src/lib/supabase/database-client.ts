import {
  databaseFailure,
  mapDatabaseErrorCode,
  type DatabaseClient,
  type DatabaseResult,
  type Row,
  type TableName,
} from "@genpilot/database";
import type { ServerSupabaseClient } from "@/lib/supabase/server";

/** Maps a PostgREST error to our own result without leaking the provider text. */
function providerFailure(code: string | null | undefined): DatabaseResult<never> {
  return databaseFailure(mapDatabaseErrorCode(code));
}

/**
 * The Supabase implementation of the `DatabaseClient` port. It uses the
 * session-scoped server client (anon key and the user cookie), so every query
 * runs as the signed-in user and row-level policies apply.
 */
export function createSupabaseDatabaseClient(supabase: ServerSupabaseClient): DatabaseClient {
  return {
    async select(table: TableName, options) {
      let query = supabase.from(table).select("*");
      if (options?.match) {
        for (const [column, value] of Object.entries(options.match)) {
          query = value === null ? query.is(column, null) : query.eq(column, value);
        }
      }
      if (options?.orderBy) {
        query = query.order(options.orderBy.column, {
          ascending: options.orderBy.ascending ?? true,
        });
      }
      if (options?.limit !== undefined) query = query.limit(options.limit);
      const { data, error } = await query;
      if (error) return providerFailure(error.code);
      return { ok: true, data: (data ?? []) as Row[] };
    },

    async insert(table: TableName, values: Row) {
      const { data, error } = await supabase.from(table).insert(values).select("*").single();
      if (error) return providerFailure(error.code);
      return { ok: true, data: data as Row };
    },

    async upsert(table: TableName, values: Row, options) {
      const { data, error } = await supabase
        .from(table)
        .upsert(values, { onConflict: options.onConflict })
        .select("*")
        .single();
      if (error) return providerFailure(error.code);
      return { ok: true, data: data as Row };
    },

    async update(table: TableName, match, values) {
      let query = supabase.from(table).update(values);
      for (const [column, value] of Object.entries(match)) {
        query = value === null ? query.is(column, null) : query.eq(column, value);
      }
      const { data, error } = await query.select("*");
      if (error) return providerFailure(error.code);
      return { ok: true, data: (data ?? []) as Row[] };
    },

    async delete(table: TableName, match) {
      let query = supabase.from(table).delete();
      for (const [column, value] of Object.entries(match)) {
        query = value === null ? query.is(column, null) : query.eq(column, value);
      }
      const { data, error } = await query.select("*");
      if (error) return providerFailure(error.code);
      return { ok: true, data: { count: (data ?? []).length } };
    },
  };
}
