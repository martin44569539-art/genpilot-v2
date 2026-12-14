import { okResponse, requirePermission } from "@/lib/api/guard";

export const dynamic = "force-dynamic";

/** The caller's own account. A session and `chat:read` are both required. */
export async function GET(): Promise<Response> {
  const access = await requirePermission("chat:read");
  if (!access.ok) return access.response;

  return okResponse({
    id: access.user.id,
    email: access.user.email,
    role: access.user.role,
  });
}
