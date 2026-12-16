import type { Metadata } from "next";
import { AccessNotice } from "@/features/workspace/access-notice";
import { WorkspaceSettings } from "@/features/workspace/workspace-settings";
import { loadWorkspaceAccess } from "@/lib/workspace";

export const metadata: Metadata = { title: "Espacio" };

export default async function WorkspacePage() {
  const access = await loadWorkspaceAccess();
  if (!access.ok) return <AccessNotice access={access} />;

  return <WorkspaceSettings access={access.data} />;
}
