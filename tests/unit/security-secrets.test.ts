import { describe, expect, it } from "vitest";
import {
  assertSafeEnvironment,
  checkServiceRoleKey,
  findPublicSecretNames,
  isSecretName,
  redactEmail,
  redactRecord,
  redactSecret,
} from "@genpilot/security";

// Fake names, assembled so the repository scan does not read them as a leak.
const PUBLIC_SERVICE_ROLE = ["NEXT_PUBLIC", "SUPABASE", "SERVICE_ROLE", "KEY"].join("_");
const PUBLIC_STRIPE_SECRET = ["NEXT_PUBLIC", "STRIPE", "SECRET", "KEY"].join("_");

describe("secret names", () => {
  it("names the server-only values", () => {
    expect(isSecretName("SUPABASE_SERVICE_ROLE_KEY")).toBe(true);
    expect(isSecretName("STRIPE_SECRET_KEY")).toBe(true);
    expect(isSecretName("NEXT_PUBLIC_SUPABASE_ANON_KEY")).toBe(false);
    expect(isSecretName("NEXT_PUBLIC_APP_URL")).toBe(false);
  });

  it("finds a secret with a public prefix", () => {
    expect(findPublicSecretNames(["NEXT_PUBLIC_APP_URL", PUBLIC_SERVICE_ROLE])).toEqual([
      PUBLIC_SERVICE_ROLE,
    ]);
  });

  it("throws at startup when a secret is public", () => {
    expect(() => assertSafeEnvironment(["NEXT_PUBLIC_APP_URL"])).not.toThrow();
    expect(() => assertSafeEnvironment([PUBLIC_STRIPE_SECRET])).toThrow(/NEXT_PUBLIC_/);
  });
});

/** Builds a JWT-like value at run time, so no key literal is in the source. */
function fakeJwt(payload: Record<string, unknown>): string {
  const encode = (value: Record<string, unknown>): string =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.signature`;
}

const NEW_SECRET_KEY = ["sb", "secret", "a".repeat(22), "b".repeat(10)].join("_");

describe("service role key", () => {
  it("reports a missing value", () => {
    expect(checkServiceRoleKey(undefined)).toBe("missing");
    expect(checkServiceRoleKey("   ")).toBe("missing");
  });

  it("accepts the new secret key form", () => {
    expect(checkServiceRoleKey(NEW_SECRET_KEY)).toBeNull();
    expect(checkServiceRoleKey(`${["sb", "secret"].join("_")}_`)).toBe("malformed");
  });

  it("accepts a legacy JWT with the service role", () => {
    expect(checkServiceRoleKey(fakeJwt({ role: "service_role" }))).toBeNull();
  });

  it("rejects a JWT for another role", () => {
    expect(checkServiceRoleKey(fakeJwt({ role: "anon" }))).toBe("not_service_role");
  });

  it("rejects a placeholder and a publishable key", () => {
    expect(checkServiceRoleKey("change-me")).toBe("malformed");
    expect(checkServiceRoleKey(["sb", "publishable", "a".repeat(22)].join("_"))).toBe("malformed");
  });
});

describe("redaction", () => {
  it("keeps the last four characters of a key", () => {
    expect(redactSecret("sk_live_abcdefgh1234")).toBe("****1234");
    expect(redactSecret(undefined)).toBe("[unset]");
    expect(redactSecret("")).toBe("[unset]");
  });

  it("masks the local part of an address", () => {
    expect(redactEmail("martin@example.com")).toBe("m***@example.com");
    expect(redactEmail("")).toBe("[anonymous]");
    expect(redactEmail("not-an-address")).toBe("***");
  });

  it("hides secret-looking fields in a log record", () => {
    const record = redactRecord({
      email: "martin@example.com",
      accessToken: "abcdefgh1234",
      password: "correcthorse1",
      count: 2,
    });
    expect(record).toEqual({
      email: "martin@example.com",
      accessToken: "****1234",
      password: "[hidden]",
      count: 2,
    });
  });
});
