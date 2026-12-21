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
    expect(clear?.stances).toEqual(["self"]);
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

  it("matches 自認 and 公認 labels in keyword search", () => {
    const selfHits = filterVLivers(
      vlivers,
      { query: "自認", industryId: null, tag: null, platform: null },
      industries,
    );
    const officialHits = filterVLivers(
      vlivers,
      { query: "公認", industryId: null, tag: null, platform: null },
      industries,
    );

    expect(selfHits.some((item) => item.id === "clearusui")).toBe(true);
    expect(selfHits.every((item) => item.stances.includes("self"))).toBe(true);
    expect(officialHits.some((item) => item.id === "ibara-hiyori")).toBe(true);
    expect(officialHits.every((item) => item.stances.includes("official"))).toBe(
      true,
    );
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

describe("affiliation stances", () => {
  it("keeps both labels when a person is official and self-identified", () => {
    const ao = getVLivers().find((item) => item.id === "sorano-ao");
    expect(ao?.stances).toEqual(["self", "official"]);
  });

  it("does not treat game streaming or agency membership as game industry", () => {
    const vlivers = getVLivers();
    const formerGameIds = [
      "sakura-miko",
      "kaga-sumire",
      "kaga-nazuna",
      "kogara-toto",
      "ichinose-uruha",
      "shirakami-fubuki",
      "nekomata-okayu",
      "inugami-korone",
      "yakumo-beni",
      "ookami-mio",
    ];

    for (const id of formerGameIds) {
      const vliver = vlivers.find((item) => item.id === id);
      expect(vliver).toBeDefined();
      expect(vliver?.industryIds.includes("game")).toBe(false);
    }
    expect(vlivers.some((item) => item.industryIds.includes("game"))).toBe(
      false,
    );
  });
});
