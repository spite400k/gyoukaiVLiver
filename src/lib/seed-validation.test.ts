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
  expect(Array.isArray(vliver.stances)).toBe(true);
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

  it("covers every top-level industry except game, which now requires official recognition", () => {
    const covered = new Set(vlivers.flatMap((item) => item.industryIds));
    for (const industry of industries) {
      if (industry.id === "game") {
        continue;
      }
      expect(covered.has(industry.id)).toBe(true);
    }
  });

  it("uses only known stance labels and keeps both when applicable", () => {
    const allowed = new Set(["official", "self"]);
    let both = 0;
    for (const vliver of vlivers) {
      for (const stance of vliver.stances) {
        expect(allowed.has(stance)).toBe(true);
      }
      expect(new Set(vliver.stances).size).toBe(vliver.stances.length);
      if (
        vliver.stances.includes("official") &&
        vliver.stances.includes("self")
      ) {
        both += 1;
      }
    }
    expect(both).toBeGreaterThan(0);
    expect(vlivers.some((item) => item.stances.includes("self"))).toBe(true);
    expect(vlivers.some((item) => item.stances.includes("official"))).toBe(true);
  });

  it("does not assign game industry without official game recognition in sources", () => {
    for (const vliver of vlivers) {
      if (!vliver.industryIds.includes("game")) {
        continue;
      }
      const evidence = `${vliver.summary} ${(vliver.sources ?? []).join(" ")}`;
      expect(/ゲーム.+(公認|公式)|公認.+ゲーム|公式.+ゲーム/.test(evidence)).toBe(
        true,
      );
    }
  });
});
