import { describe, expect, it } from "vitest";
import { mergeCatalogVLivers } from "@/lib/catalog";
import type { VLiver } from "@/lib/types";
import { submissionToVLiver } from "./approve";
import type { SubmissionRecord } from "./types";

function pending(partial: Partial<SubmissionRecord> = {}): SubmissionRecord {
  return {
    id: "sub-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    status: "pending",
    name: "変換テスト",
    xHandle: "convert_handle",
    xUrl: "https://x.com/convert_handle",
    industryId: "sports",
    collaborators: ["チームA"],
    summary: "説明文",
    sourceUrl: "https://example.com/a",
    platformUrl: "https://twitch.tv/convert_handle",
    stances: ["self"],
    ...partial,
  };
}

describe("submissionToVLiver", () => {
  it("converts to seed-compatible VLiver shape", () => {
    const vliver = submissionToVLiver(pending());
    expect(vliver).toMatchObject({
      id: "convert_handle",
      name: "変換テスト",
      xHandle: "convert_handle",
      xUrl: "https://x.com/convert_handle",
      industryIds: ["sports"],
      collaborators: ["チームA"],
      platforms: ["x", "twitch"],
      sources: ["https://example.com/a"],
      stances: ["self"],
      geo: null,
    });
    expect(vliver.tags.length).toBeGreaterThan(0);
  });

  it("requires industry assignment for other", () => {
    expect(() =>
      submissionToVLiver(
        pending({ industryId: "other", industryOther: "新しい業界" }),
      ),
    ).toThrow(/業界ID/);
  });

  it("accepts industry override for other submissions", () => {
    const vliver = submissionToVLiver(
      pending({ industryId: "other", industryOther: "新しい業界" }),
      { industryIds: ["media"], tags: ["新しい業界"] },
    );
    expect(vliver.industryIds).toEqual(["media"]);
    expect(vliver.tags).toContain("新しい業界");
  });
});

describe("mergeCatalogVLivers", () => {
  it("prefers seed when handle conflicts", () => {
    const seed: VLiver[] = [
      {
        id: "seed1",
        name: "シード",
        xHandle: "same_handle",
        xUrl: "https://x.com/same_handle",
        industryIds: ["game"],
        collaborators: [],
        tags: ["seed"],
        platforms: ["x"],
        summary: "seed",
        stances: ["self"],
        geo: null,
      },
    ];
    const approved: VLiver[] = [
      {
        id: "approved1",
        name: "承認",
        xHandle: "same_handle",
        xUrl: "https://x.com/same_handle",
        industryIds: ["game"],
        collaborators: [],
        tags: ["approved"],
        platforms: ["x"],
        summary: "approved",
        stances: ["official"],
        geo: null,
      },
      {
        id: "approved2",
        name: "新規",
        xHandle: "brand_new",
        xUrl: "https://x.com/brand_new",
        industryIds: ["game"],
        collaborators: [],
        tags: ["new"],
        platforms: ["x"],
        summary: "new",
        stances: ["self", "official"],
        geo: null,
      },
    ];
    const merged = mergeCatalogVLivers(seed, approved);
    expect(merged).toHaveLength(2);
    expect(merged.map((item) => item.id)).toEqual(["seed1", "approved2"]);
  });
});
