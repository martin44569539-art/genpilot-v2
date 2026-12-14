import { describe, expect, it } from "vitest";
import {
  checkNewPassword,
  isOperatorEmail,
  normalizeEmail,
  parseOperatorAllowlist,
  validateNewPasswordInput,
  validatePasswordResetRequest,
  validateSignInInput,
} from "@genpilot/security";

describe("validateSignInInput", () => {
  it("normalizes the address and keeps the password as given", () => {
    const result = validateSignInInput({
      email: "  Operator@Example.COM ",
      password: " CorrectHorse1 ",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.email).toBe("operator@example.com");
      expect(result.value.password).toBe(" CorrectHorse1 ");
    }
  });

  it("rejects an empty body", () => {
    const result = validateSignInInput(undefined);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.map((issue) => issue.field)).toEqual(["email", "password"]);
    }
  });

  it("rejects a malformed address", () => {
    const result = validateSignInInput({ email: "operator@", password: "x" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0]?.code).toBe("invalid_email");
  });

  it("rejects an over-long password instead of sending it", () => {
    const result = validateSignInInput({ email: "a@b.co", password: "x".repeat(129) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0]?.code).toBe("too_long");
  });
});

describe("new password rules", () => {
  it("requires twelve characters, a letter and a number", () => {
    expect(checkNewPassword("short1")?.code).toBe("too_short");
    expect(checkNewPassword("onlylettershere")?.code).toBe("needs_number");
    expect(checkNewPassword("1234567890123")?.code).toBe("needs_letter");
    expect(checkNewPassword("correcthorse1")).toBeNull();
  });

  it("rejects a mismatched confirmation", () => {
    const result = validateNewPasswordInput({
      password: "correcthorse1",
      confirmPassword: "correcthorse2",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0]?.code).toBe("mismatch");
  });

  it("accepts a matching pair", () => {
    const result = validateNewPasswordInput({
      password: "correcthorse1",
      confirmPassword: "correcthorse1",
    });
    expect(result.ok).toBe(true);
  });
});

describe("validatePasswordResetRequest", () => {
  it("rejects a missing address", () => {
    const result = validatePasswordResetRequest({});
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0]?.code).toBe("required");
  });
});

describe("operator allowlist", () => {
  it("parses a mixed list into unique lower-case addresses", () => {
    const list = parseOperatorAllowlist(
      " Martin@Example.com, ops@example.com; martin@example.com ",
    );
    expect(list).toEqual(["martin@example.com", "ops@example.com"]);
  });

  it("treats an empty list as nobody", () => {
    expect(parseOperatorAllowlist(undefined)).toEqual([]);
    expect(isOperatorEmail("martin@example.com", [])).toBe(false);
  });

  it("matches an address regardless of case and spaces", () => {
    expect(isOperatorEmail(" MARTIN@example.com ", ["martin@example.com"])).toBe(true);
    expect(isOperatorEmail("other@example.com", ["martin@example.com"])).toBe(false);
    expect(isOperatorEmail("", ["martin@example.com"])).toBe(false);
  });

  it("normalizes an address the same way everywhere", () => {
    expect(normalizeEmail("  A@B.CO ")).toBe("a@b.co");
  });
});
