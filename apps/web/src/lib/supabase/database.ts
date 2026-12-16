import type { DatabaseClient } from "@genpilot/database";
import { createSupabaseDatabaseClient } from "@/lib/supabase/database-client";
import { createSupabaseServerClient, type ServerSupabaseClient } from "@/lib/supabase/server";

export type RequestDatabase = { supabase: ServerSupabaseClient; db: DatabaseClient };

/**
 * The session-scoped data client for one request. It returns null when
 * Supabase is not configured, so the page can say so instead of crashing.
 */
export async function createRequestDatabase(): Promise<RequestDatabase | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  return { supabase, db: createSupabaseDatabaseClient(supabase) };
}
