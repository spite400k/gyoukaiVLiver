import { afterEach, describe, expect, it } from "vitest";
import { safeEqualString, verifyAdminPassword } from "./password";
import { createSessionToken, verifySessionToken } from "./session";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("safeEqualString", () => {
  it("compares equal and unequal strings safely", () => {
    expect(safeEqualString("secret", "secret")).toBe(true);
    expect(safeEqualString("secret", "Secret")).toBe(false);
    expect(safeEqualString("short", "longer-value")).toBe(false);
  });
});

describe("verifyAdminPassword", () => {
  it("returns false when ADMIN_PASSWORD is unset", () => {
    delete process.env.ADMIN_PASSWORD;
    expect(verifyAdminPassword("anything")).toBe(false);
  });

  it("accepts only the configured password", () => {
    process.env.ADMIN_PASSWORD = "correct-horse";
    expect(verifyAdminPassword("correct-horse")).toBe(true);
    expect(verifyAdminPassword("wrong-horse")).toBe(false);
  });
});

describe("session token", () => {
  it("creates and verifies a signed token", () => {
    process.env.ADMIN_PASSWORD = "pw";
    process.env.ADMIN_SESSION_SECRET = "session-secret";
    const token = createSessionToken();
    expect(token).toBeTruthy();
    expect(verifySessionToken(token)).toBe(true);
    expect(verifySessionToken(`${token}x`)).toBe(false);
    expect(verifySessionToken(undefined)).toBe(false);
  });

  it("rejects expired tokens", () => {
    process.env.ADMIN_SESSION_SECRET = "session-secret";
    const token = createSessionToken(Date.now() - 1000 * 60 * 60 * 13);
    expect(verifySessionToken(token)).toBe(false);
  });
});
