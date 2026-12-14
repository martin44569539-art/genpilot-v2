import type { Metadata } from "next";
import { RecoverForm } from "@/features/auth/recover-form";
import { readSupabaseConfig } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Recuperar acceso" };

export default function RecoverPage() {
  return <RecoverForm configured={Boolean(readSupabaseConfig())} />;
}
