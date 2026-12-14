import { describe, expect, it } from "vitest";
import {
  authorize,
  createAuditRecorder,
  createAuthenticationService,
  decideNavigation,
  isOperatorEmail,
  type AuthGateway,
  type SessionUser,
} from "@genpilot/security";

type Seed = { id: string; email: string; password: string };

type Call = { method: string; input?: unknown };

function createFakeGateway(seeds: Seed[]) {
  const calls: Call[] = [];
  let signedInEmail: string | null = null;

  const gateway: AuthGateway = {
    async signInWithPassword({ email, password }) {
      calls.push({ method: "signInWithPassword", input: { email } });
      const seed = seeds.find(
        (candidate) => candidate.email.toLowerCase() === email && candidate.password === password,
      );
      if (!seed) return { ok: false, code: "invalid_credentials", issues: [] };
      signedInEmail = seed.email;
      return { ok: true, value: { id: seed.id, email: seed.email } };
    },
    async signOut() {
      calls.push({ method: "signOut" });
      signedInEmail = null;
      return { ok: true, value: null };
    },
    async requestPasswordReset({ email, redirectTo }) {
      calls.push({ method: "requestPasswordReset", input: { email, redirectTo } });
      return { ok: true, value: null };
    },
    async updatePassword() {
      calls.push({ method: "updatePassword" });
      if (!signedInEmail) return { ok: false, code: "no_session", issues: [] };
      return { ok: true, value: null };
    },
  };

  return { gateway, calls, isSignedIn: () => signedInEmail !== null };
}

const ALLOWLIST = ["operator@example.com"];
const seeds: Seed[] = [
  { id: "u_1", email: "operator@example.com", password: "correcthorse1" },
  { id: "u_2", email: "stranger@example.com", password: "correcthorse1" },
];

function build(options: { allowlist?: string[]; seeds?: Seed[] } = {}) {
  const fake = createFakeGateway(options.seeds ?? seeds);
  const audit = createAuditRecorder();
  const service = createAuthenticationService({
    gateway: fake.gateway,
    operatorEmails: options.allowlist ?? ALLOWLIST,
    resetRedirectTo: "https://app.example.com/auth/callback?next=/restablecer",
    audit,
  });
  return { ...fake, service, audit };
}

describe("sign in", () => {
  it("lets the operator in", async () => {
    const { service, isSignedIn, audit } = build();
    const result = await service.signIn({
      email: "Operator@Example.com",
      password: "correcthorse1",
    });

    expect(result.ok).toBe(true);
    expect(isSignedIn()).toBe(true);
    expect(audit.events().at(-1)).toMatchObject({
      action: "auth.sign_in",
      outcome: "success",
      actorEmail: "o***@example.com",
    });
  });

  it("rejects a wrong password without a session", async () => {
    const { service, isSignedIn } = build();
    const result = await service.signIn({ email: "operator@example.com", password: "wronghorse1" });

    expect(result).toEqual({ ok: false, code: "invalid_credentials", issues: [] });
    expect(isSignedIn()).toBe(false);
  });

  it("closes the session of an account outside the allowlist", async () => {
    const { service, isSignedIn, calls, audit } = build();
    const result = await service.signIn({
      email: "stranger@example.com",
      password: "correcthorse1",
    });

    expect(result).toEqual({ ok: false, code: "not_operator", issues: [] });
    expect(calls.some((call) => call.method === "signOut")).toBe(true);
    expect(isSignedIn()).toBe(false);
    expect(audit.events().at(-1)).toMatchObject({
      action: "auth.sign_in_failed",
      outcome: "failure",
      reason: "not_operator",
    });
  });

  it("signs nobody in when the allowlist is empty", async () => {
    const { service, isSignedIn } = build({ allowlist: [] });
    const result = await service.signIn({
      email: "operator@example.com",
      password: "correcthorse1",
    });

    expect(result.ok).toBe(false);
    expect(isSignedIn()).toBe(false);
  });

  it("does not call the provider for malformed input", async () => {
    const { service, calls } = build();
    const result = await service.signIn({ email: "not-an-email", password: "" });

    expect(result.ok).toBe(false);
    expect(calls).toHaveLength(0);
  });
});

describe("password recovery", () => {
  it("sends a link for the operator and nothing for a stranger", async () => {
    const { service, calls } = build();

    const known = await service.requestPasswordReset({ email: "operator@example.com" });
    expect(known.ok).toBe(true);
    expect(calls).toEqual([
      {
        method: "requestPasswordReset",
        input: {
          email: "operator@example.com",
          redirectTo: "https://app.example.com/auth/callback?next=/restablecer",
        },
      },
    ]);

    const unknown = await service.requestPasswordReset({ email: "stranger@example.com" });
    expect(unknown).toEqual({ ok: true, value: null });
    expect(calls).toHaveLength(1);
  });

  it("refuses a new password without a session", async () => {
    const { service } = build();
    const result = await service.setNewPassword({
      password: "correcthorse1",
      confirmPassword: "correcthorse1",
    });

    expect(result).toEqual({ ok: false, code: "no_session", issues: [] });
  });

  it("refuses a weak new password before the provider sees it", async () => {
    const { service, calls } = build();
    const result = await service.setNewPassword({ password: "short", confirmPassword: "short" });

    expect(result.ok).toBe(false);
    expect(calls).toHaveLength(0);
  });
});

describe("sign out", () => {
  it("closes the session", async () => {
    const { service, isSignedIn, audit } = build();
    await service.signIn({ email: "operator@example.com", password: "correcthorse1" });
    const result = await service.signOut();

    expect(result.ok).toBe(true);
    expect(isSignedIn()).toBe(false);
    expect(audit.events().at(-1)).toMatchObject({ action: "auth.sign_out", outcome: "success" });
  });
});

describe("from sign-in to a page", () => {
  /** The same three steps the app runs: allowlist, session, permission. */
  function resolveSession(email: string, allowlist: string[]): SessionUser | null {
    if (!isOperatorEmail(email, allowlist)) return null;
    return { id: "u_1", email, role: "owner" };
  }

  it("lets an authorized operator open a private page", async () => {
    const { service } = build();
    const result = await service.signIn({
      email: "operator@example.com",
      password: "correcthorse1",
    });
    expect(result.ok).toBe(true);

    const session = resolveSession("operator@example.com", ALLOWLIST);
    expect(decideNavigation({ pathname: "/settings", authenticated: Boolean(session) })).toEqual({
      action: "allow",
    });
    expect(session).not.toBeNull();
    if (session) expect(authorize(session, "settings:read").allowed).toBe(true);
  });

  it("turns a stranger into an anonymous visitor", async () => {
    const { service } = build();
    const result = await service.signIn({
      email: "stranger@example.com",
      password: "correcthorse1",
    });
    expect(result.ok).toBe(false);

    const session = resolveSession("stranger@example.com", ALLOWLIST);
    expect(session).toBeNull();
    expect(decideNavigation({ pathname: "/settings", authenticated: Boolean(session) })).toEqual({
      action: "redirect",
      location: "/login?next=%2Fsettings",
    });
  });

  it("keeps the private API closed to an anonymous caller", () => {
    expect(decideNavigation({ pathname: "/api/v1/me", authenticated: false })).toEqual({
      action: "deny",
      status: 401,
      reason: "unauthenticated",
    });
  });
});
