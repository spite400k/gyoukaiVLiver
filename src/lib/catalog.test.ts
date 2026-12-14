import { describe, expect, it } from "vitest";
import {
  countByIndustry,
  filterVLivers,
  getAllPlatforms,
  getAllTags,
  getIndustries,
  getVLivers,
  matchesFilters,
} from "./catalog";

describe("catalog seed", () => {
  it("includes 宇推くりあ with JAXA / Liella industries", () => {
    const vlivers = getVLivers();
    const clear = vlivers.find((item) => item.id === "clearusui");

    expect(clear).toBeDefined();
    expect(clear?.name).toBe("宇推くりあ");
    expect(clear?.xHandle).toBe("clearusui");
    expect(clear?.xUrl).toBe("https://x.com/clearusui");
    expect(clear?.industryIds).toEqual(
      expect.arrayContaining(["space", "idol-anime"]),
    );
    expect(clear?.collaborators).toEqual(
      expect.arrayContaining(["Liella!", "JAXA"]),
    );
    expect(clear?.geo).toBeNull();
  });

  it("loads industry tree entries used by the map", () => {
    const industries = getIndustries();
    const ids = industries.map((item) => item.id);

    expect(ids).toEqual(
      expect.arrayContaining([
        "space",
        "idol-anime",
        "game",
        "corporate",
        "local-gov",
        "education",
        "sports",
        "food",
        "transport",
        "media",
      ]),
    );
  });
});

describe("filterVLivers", () => {
  const industries = getIndustries();
  const vlivers = getVLivers();

  it("filters by industry", () => {
    const result = filterVLivers(
      vlivers,
      { query: "", industryId: "space", tag: null, platform: null },
      industries,
    );

    expect(result.every((item) => item.industryIds.includes("space"))).toBe(
      true,
    );
    expect(result.some((item) => item.id === "clearusui")).toBe(true);
  });

  it("filters by query across name and tags", () => {
    const result = filterVLivers(
      vlivers,
      { query: "くりあ", industryId: null, tag: null, platform: null },
      industries,
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe("clearusui");
  });

  it("filters by platform and tag together", () => {
    const result = filterVLivers(
      vlivers,
      { query: "", industryId: null, tag: "ゲーム", platform: "twitch" },
      industries,
    );

    expect(result.length).toBeGreaterThan(0);
    expect(
      result.every(
        (item) => item.tags.includes("ゲーム") && item.platforms.includes("twitch"),
      ),
    ).toBe(true);
  });

  it("returns empty when nothing matches", () => {
    const result = filterVLivers(
      vlivers,
      {
        query: "存在しないキーワードxyz",
        industryId: null,
        tag: null,
        platform: null,
      },
      industries,
    );

    expect(result).toEqual([]);
  });
});

describe("catalog helpers", () => {
  it("aggregates tags, platforms, and industry counts", () => {
    const industries = getIndustries();
    const vlivers = getVLivers();
    const tags = getAllTags(vlivers);
    const platforms = getAllPlatforms(vlivers);
    const counts = countByIndustry(vlivers, industries);

    expect(tags).toContain("JAXA");
    expect(platforms).toContain("x");
    expect(counts.get("space")).toBeGreaterThan(0);
  });

  it("matchesFilters respects missing query", () => {
    const vliver = getVLivers()[0];
    expect(vliver).toBeDefined();
    if (!vliver) return;

    expect(
      matchesFilters(
        vliver,
        { query: "   ", industryId: null, tag: null, platform: null },
        new Map(),
      ),
    ).toBe(true);
  });
});
