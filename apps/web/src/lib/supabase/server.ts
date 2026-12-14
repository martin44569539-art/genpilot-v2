import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { readSupabaseConfig } from "@/lib/supabase/config";

export type ServerSupabaseClient = ReturnType<typeof createServerClient>;

/**
 * Server-only Supabase client. The anon key is public by design; the service
 * role key is never used here.
 * Returns null when the provider is not configured, so the app can say so
 * instead of crashing.
 */
export async function createSupabaseServerClient(): Promise<ServerSupabaseClient | null> {
  const config = readSupabaseConfig();
  if (!config) return null;

  const cookieStore = await cookies();

  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // A server component cannot write cookies. The proxy refreshes them.
        }
      },
    },
  });
}
