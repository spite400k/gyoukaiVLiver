import { describe, expect, it } from "vitest";
import { readJsonBodyLimited } from "./body-limit";

describe("readJsonBodyLimited", () => {
  it("parses a small JSON body", async () => {
    const request = new Request("https://example.com", {
      method: "POST",
      body: JSON.stringify({ hello: "world" }),
      headers: { "content-type": "application/json" },
    });
    const result = await readJsonBodyLimited<{ hello: string }>(request, 1024);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.hello).toBe("world");
  });

  it("rejects oversized Content-Length before reading", async () => {
    const request = new Request("https://example.com", {
      method: "POST",
      body: "{}",
      headers: {
        "content-type": "application/json",
        "content-length": "99999",
      },
    });
    const result = await readJsonBodyLimited(request, 100);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.status).toBe(413);
  });

  it("rejects invalid JSON", async () => {
    const request = new Request("https://example.com", {
      method: "POST",
      body: "{not-json",
      headers: { "content-type": "application/json" },
    });
    const result = await readJsonBodyLimited(request, 1024);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.status).toBe(400);
  });
});
