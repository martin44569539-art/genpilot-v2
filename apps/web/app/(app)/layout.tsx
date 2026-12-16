import type { ReactNode } from "react";
import { listWorkspaceProjects } from "@genpilot/project-manager";
import { AppShell } from "@/components/app-shell";
import type { SidebarProject } from "@/components/app-sidebar";
import { requireSessionUser } from "@/lib/auth";
import { loadWorkspaceAccess } from "@/lib/workspace";

/** A private page is never cached: the session check must run on every request. */
export const dynamic = "force-dynamic";

/** Every page inside this group needs a verified operator session. */
export default async function ShellLayout({ children }: { children: ReactNode }) {
  const user = await requireSessionUser();

  let projects: SidebarProject[] = [];
  const access = await loadWorkspaceAccess();
  if (access.ok) {
    const result = await listWorkspaceProjects(access.data.db, access.data.workspace.id);
    if (result.ok) {
      projects = result.data.map((project) => ({ id: project.id, name: project.name }));
    }
  }

  return (
    <AppShell user={{ email: user.email, role: user.role ?? "owner" }} projects={projects}>
      {children}
    </AppShell>
  );
}
