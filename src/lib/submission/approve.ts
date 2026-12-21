import { normalizeStances } from "@/lib/catalog";
import type { AffiliationStance, Platform, VLiver } from "@/lib/types";
import type { SubmissionRecord } from "./types";

function slugifyHandle(handle: string): string {
  return handle.toLowerCase().replace(/[^a-z0-9_]/g, "");
}

function detectPlatforms(platformUrl?: string): Platform[] {
  const platforms: Platform[] = ["x"];
  if (!platformUrl) {
    return platforms;
  }
  const lower = platformUrl.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    platforms.push("youtube");
  } else if (lower.includes("twitch.tv")) {
    platforms.push("twitch");
  } else {
    platforms.push("other");
  }
  return platforms;
}

/**
 * 投稿レコードをシードと同じ VLiver 形式へ変換する。
 * industryId が other の場合は industryIds を空にせず、タグにその他業界名を載せ、
 * industryIds には media（汎用）を仮置きせず、管理編集で指定されたものを優先する。
 */
export function submissionToVLiver(
  submission: SubmissionRecord,
  overrides?: {
    industryIds?: string[];
    tags?: string[];
    platforms?: Platform[];
    stances?: AffiliationStance[];
    id?: string;
  },
): VLiver {
  const industryIds =
    overrides?.industryIds ??
    (submission.industryId === "other"
      ? []
      : [submission.industryId]);

  if (industryIds.length === 0) {
    throw new Error(
      "承認には有効な業界IDが必要です。「その他」の場合は管理画面で既存業界を割り当ててください。",
    );
  }

  const tags =
    overrides?.tags ??
    [
      ...submission.collaborators.slice(0, 3),
      ...(submission.industryOther ? [submission.industryOther] : []),
    ].filter(Boolean);

  const uniqueTags = [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))];
  if (uniqueTags.length === 0) {
    uniqueTags.push(submission.name);
  }

  return {
    id: overrides?.id ?? slugifyHandle(submission.xHandle),
    name: submission.name,
    xHandle: submission.xHandle,
    xUrl: submission.xUrl,
    industryIds,
    collaborators: [...submission.collaborators],
    tags: uniqueTags,
    platforms: overrides?.platforms ?? detectPlatforms(submission.platformUrl),
    summary: submission.summary,
    sources: [submission.sourceUrl],
    stances: normalizeStances(overrides?.stances ?? submission.stances),
    geo: null,
  };
}
