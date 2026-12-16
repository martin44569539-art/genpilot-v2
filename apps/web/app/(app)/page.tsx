import type { Metadata } from "next";
import { listApplications, listLibraryItems } from "@genpilot/database";
import { listWorkspaceProjects } from "@genpilot/project-manager";
import { DashboardView } from "@/features/dashboard/dashboard-view";
import { AccessNotice } from "@/features/workspace/access-notice";
import { roleLabel } from "@/features/workspace/workspace-settings";
import { loadWorkspaceAccess } from "@/lib/workspace";

export const metadata: Metadata = { title: "Inicio" };

export default async function DashboardPage() {
  const access = await loadWorkspaceAccess();
  if (!access.ok) return <AccessNotice access={access} />;

  const { db, workspace, members, user, role } = access.data;
  const projectsResult = await listWorkspaceProjects(db, workspace.id);
  const projects = projectsResult.ok ? projectsResult.data : [];

  const [applicationResults, libraryResult] = await Promise.all([
    Promise.all(projects.map((project) => listApplications(db, project.id))),
    listLibraryItems(db, workspace.id),
  ]);

  const applicationsCount = applicationResults.reduce(
    (total, result) => total + (result.ok ? result.data.length : 0),
    0,
  );
  const libraryItems = libraryResult.ok ? libraryResult.data : [];
  const currentRole = role ?? members.find((member) => member.userId === user.id)?.role ?? "viewer";

  return (
    <DashboardView
      data={{
        userEmail: user.email,
        workspaceName: workspace.name,
        roleLabel: roleLabel(currentRole),
        projects,
        applicationsCount,
        libraryCount: libraryItems.length,
        libraryItems,
      }}
    />
  );
}
