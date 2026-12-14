import { describe, expect, it } from "vitest";
import { getIndustries, getVLivers } from "./catalog";
import type { Platform, VLiver } from "./types";

const REQUIRED_PLATFORMS = new Set<Platform>(["x", "youtube", "twitch", "other"]);
const X_URL_PATTERN = /^https:\/\/(x|twitter)\.com\/[A-Za-z0-9_]+\/?$/;
const SOURCE_URL_PATTERN = /^https?:\/\/.+/i;

function assertRequiredFields(vliver: VLiver) {
  expect(vliver.id.trim().length).toBeGreaterThan(0);
  expect(vliver.name.trim().length).toBeGreaterThan(0);
  expect(vliver.xHandle.trim().length).toBeGreaterThan(0);
  expect(vliver.xUrl.trim().length).toBeGreaterThan(0);
  expect(Array.isArray(vliver.industryIds)).toBe(true);
  expect(vliver.industryIds.length).toBeGreaterThan(0);
  expect(Array.isArray(vliver.collaborators)).toBe(true);
  expect(Array.isArray(vliver.tags)).toBe(true);
  expect(vliver.tags.length).toBeGreaterThan(0);
  expect(Array.isArray(vliver.platforms)).toBe(true);
  expect(vliver.platforms.length).toBeGreaterThan(0);
  expect(vliver.summary.trim().length).toBeGreaterThan(0);
  expect(vliver.geo).toBeNull();
}

describe("seed data validation", () => {
  const industries = getIndustries();
  const vlivers = getVLivers();
  const industryIds = new Set(industries.map((item) => item.id));

  it("keeps a broad real-data catalog size", () => {
    expect(vlivers.length).toBeGreaterThanOrEqual(40);
    expect(vlivers.length).toBeLessThanOrEqual(80);
  });

  it("requires core fields on every vliver", () => {
    for (const vliver of vlivers) {
      assertRequiredFields(vliver);
    }
  });

  it("uses valid X URLs that match handles", () => {
    for (const vliver of vlivers) {
      expect(vliver.xUrl).toMatch(X_URL_PATTERN);
      const handleFromUrl = vliver.xUrl
        .replace(/^https:\/\/(x|twitter)\.com\//, "")
        .replace(/\/$/, "");
      expect(handleFromUrl.toLowerCase()).toBe(vliver.xHandle.toLowerCase());
    }
  });

  it("rejects duplicate ids and handles", () => {
    const ids = vlivers.map((item) => item.id);
    const handles = vlivers.map((item) => item.xHandle.toLowerCase());

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(handles).size).toBe(handles.length);
  });

  it("references only known industries and platforms", () => {
    for (const vliver of vlivers) {
      for (const industryId of vliver.industryIds) {
        expect(industryIds.has(industryId)).toBe(true);
      }
      for (const platform of vliver.platforms) {
        expect(REQUIRED_PLATFORMS.has(platform)).toBe(true);
      }
    }
  });

  it("keeps optional sources as absolute http(s) urls when present", () => {
    for (const vliver of vlivers) {
      if (!vliver.sources) continue;
      expect(vliver.sources.length).toBeGreaterThan(0);
      for (const source of vliver.sources) {
        expect(source).toMatch(SOURCE_URL_PATTERN);
      }
    }
  });

  it("covers every top-level industry at least once", () => {
    const covered = new Set(vlivers.flatMap((item) => item.industryIds));
    for (const industry of industries) {
      expect(covered.has(industry.id)).toBe(true);
    }
  });
});
