import { okResponse } from "@/lib/api/guard";

export const dynamic = "force-dynamic";

/** The only public endpoint. It says the app is up and nothing else. */
export function GET(): Response {
  return okResponse({ status: "ok", service: "genpilot-web" });
}
