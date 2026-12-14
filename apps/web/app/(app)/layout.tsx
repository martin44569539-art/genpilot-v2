import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireSessionUser } from "@/lib/auth";

/** A private page is never cached: the session check must run on every request. */
export const dynamic = "force-dynamic";

/** Every page inside this group needs a verified operator session. */
export default async function ShellLayout({ children }: { children: ReactNode }) {
  const user = await requireSessionUser();

  return <AppShell user={{ email: user.email, role: user.role ?? "owner" }}>{children}</AppShell>;
}
