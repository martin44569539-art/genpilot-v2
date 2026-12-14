import { isOperatorEmail, parseOperatorAllowlist, sanitizeRedirectPath } from "@genpilot/security";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * The recovery link lands here. The code is exchanged for a session; a session
 * that does not belong to the operator is closed at once.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const next = sanitizeRedirectPath(request.nextUrl.searchParams.get("next"), "/restablecer");
  const code = request.nextUrl.searchParams.get("code");
  const supabase = await createSupabaseServerClient();

  if (!supabase || !code) {
    return NextResponse.redirect(new URL("/login?error=link", request.url));
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  const email = data.user?.email;

  if (error || !email) {
    return NextResponse.redirect(new URL("/login?error=link", request.url));
  }

  if (!isOperatorEmail(email, parseOperatorAllowlist(process.env.OPERATOR_EMAILS))) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.redirect(new URL(next, request.url));
}
