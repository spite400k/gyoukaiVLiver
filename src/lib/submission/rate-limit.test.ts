import { describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimitState } from "./rate-limit";

describe("checkRateLimit", () => {
  it("allows until max then blocks within the window", () => {
    resetRateLimitState();
    const key = "test-key";
    const now = 1_000_000;
    expect(checkRateLimit(key, now, { max: 2, windowMs: 1000 }).allowed).toBe(
      true,
    );
    expect(
      checkRateLimit(key, now + 10, { max: 2, windowMs: 1000 }).allowed,
    ).toBe(true);
    const blocked = checkRateLimit(key, now + 20, { max: 2, windowMs: 1000 });
    expect(blocked.allowed).toBe(false);
    if (blocked.allowed) return;
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
  });
});
