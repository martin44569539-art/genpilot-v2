import { normalizeSupabaseUrl } from "@genpilot/config";

/** Reads the public Supabase values. Null means the provider is not configured. */
export type SupabaseConfig = { url: string; anonKey: string };

export function readSupabaseConfig(
  source: Record<string, string | undefined> = process.env,
): SupabaseConfig | null {
  const rawUrl = source.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = source.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!rawUrl || !anonKey) return null;
  if (!rawUrl.startsWith("http")) return null;
  return { url: normalizeSupabaseUrl(rawUrl), anonKey };
}
