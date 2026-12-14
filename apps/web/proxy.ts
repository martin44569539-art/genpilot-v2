import { createServerClient } from "@supabase/ssr";
import { decideNavigation } from "@genpilot/security";
import { NextResponse, type NextRequest } from "next/server";
import { readSupabaseConfig } from "@/lib/supabase/config";

/**
 * The network boundary. Runs before every route render, on the Node.js runtime.
 * It refreshes the Supabase session cookies, then applies the navigation rule
 * from `@genpilot/security`. It never renders and never reads the database.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  let authenticated = false;
  const config = readSupabaseConfig();

  if (config) {
    try {
      const supabase = createServerClient(config.url, config.anonKey, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet, headers) {
            for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
            response = NextResponse.next({ request });
            for (const { name, value, options } of cookiesToSet) {
              response.cookies.set(name, value, options);
            }
            for (const [key, value] of Object.entries(headers ?? {})) {
              response.headers.set(key, value);
            }
          },
        },
      });

      const { data } = await supabase.auth.getUser();
      authenticated = Boolean(data.user);
    } catch {
      // A provider outage must not turn into an open door.
      authenticated = false;
    }
  }

  const decision = decideNavigation({
    pathname: request.nextUrl.pathname,
    search: request.nextUrl.search,
    authenticated,
  });

  if (decision.action === "allow") return response;

  if (decision.action === "deny") {
    return NextResponse.json(
      { error: { code: "unauthenticated", message: "Necesitas iniciar sesión." } },
      { status: decision.status, headers: { "cache-control": "no-store" } },
    );
  }

  const url = request.nextUrl.clone();
  const [path, query] = decision.location.split("?");
  url.pathname = path ?? "/login";
  url.search = query ? `?${query}` : "";

  const redirectResponse = NextResponse.redirect(url);
  for (const cookie of response.cookies.getAll()) {
    redirectResponse.cookies.set(cookie);
  }
  return redirectResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
