import { buildLoginRedirect } from "./redirect";
import { isApiRoute, isPublicRoute, isSignedOutOnlyPage, normalizePath } from "./routes";

export type NavigationDecision =
  | { action: "allow" }
  | { action: "redirect"; location: string }
  | { action: "deny"; status: 401; reason: "unauthenticated" };

export type NavigationInput = {
  pathname: string;
  authenticated: boolean;
  search?: string;
};

/**
 * The rule the proxy applies to every request. It answers two questions:
 * may this request continue, and where must the browser go when it may not.
 */
export function decideNavigation({
  pathname,
  authenticated,
  search = "",
}: NavigationInput): NavigationDecision {
  const path = normalizePath(pathname);

  if (isSignedOutOnlyPage(path) && authenticated) {
    return { action: "redirect", location: "/" };
  }

  if (isPublicRoute(path)) return { action: "allow" };

  if (authenticated) return { action: "allow" };

  if (isApiRoute(path)) return { action: "deny", status: 401, reason: "unauthenticated" };

  return { action: "redirect", location: buildLoginRedirect(path, search) };
}
