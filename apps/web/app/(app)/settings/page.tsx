import type { Metadata } from "next";
import { authorize, permissionForRoute } from "@genpilot/security";
import { EmptyState } from "@genpilot/ui";
import { SettingsView } from "@/features/settings/settings-view";
import { requireSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Ajustes",
};

export default async function SettingsPage() {
  const user = await requireSessionUser();
  const permission = permissionForRoute("/settings") ?? "settings:read";
  const decision = authorize(user, permission);

  if (!decision.allowed) {
    return (
      <div className="page">
        <EmptyState
          title="Sin permiso"
          description="Tu cuenta no puede abrir los ajustes de este espacio."
        />
      </div>
    );
  }

  return <SettingsView user={{ email: user.email, role: user.role ?? "viewer" }} />;
}
