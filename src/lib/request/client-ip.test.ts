import { describe, expect, it } from "vitest";
import { clientIpKey } from "./client-ip";

function requestWith(headers: Record<string, string>): Request {
  return new Request("https://example.com/api", { headers });
}

describe("clientIpKey", () => {
  it("uses the rightmost X-Forwarded-For hop", () => {
    expect(
      clientIpKey(
        requestWith({ "x-forwarded-for": "1.1.1.1, 2.2.2.2, 203.0.113.9" }),
      ),
    ).toBe("203.0.113.9");
  });

  it("falls back to x-real-ip then unknown", () => {
    expect(clientIpKey(requestWith({ "x-real-ip": "198.51.100.4" }))).toBe(
      "198.51.100.4",
    );
    expect(clientIpKey(requestWith({}))).toBe("unknown");
  });
});
