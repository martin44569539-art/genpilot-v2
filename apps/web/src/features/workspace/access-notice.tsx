import { EmptyState } from "@genpilot/ui";
import type { WorkspaceAccessResult } from "@/lib/workspace";

/** Friendly panel when the workspace data cannot be loaded. */
export function AccessNotice({
  access,
}: {
  access: Extract<WorkspaceAccessResult, { ok: false }>;
}) {
  return (
    <div className="page">
      <EmptyState title="No se pudo abrir el espacio" description={access.message} />
    </div>
  );
}
