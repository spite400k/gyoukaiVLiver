import industriesSeed from "../../data/industries.json";
import vliversSeed from "../../data/vlivers.json";
import type {
  AffiliationStance,
  CatalogFilters,
  Industry,
  IndustrySeed,
  Platform,
  VLiver,
  VLiverSeed,
} from "./types";

const industriesData = industriesSeed as IndustrySeed;
const vliversData = vliversSeed as VLiverSeed;

const STANCE_ORDER: AffiliationStance[] = ["self", "official"];
const VALID_STANCES = new Set<AffiliationStance>(STANCE_ORDER);

export const STANCE_LABELS: Record<AffiliationStance, string> = {
  self: "自認",
  official: "公認",
};

export function normalizeStances(value: unknown): AffiliationStance[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const unique = new Set<AffiliationStance>();
  for (const item of value) {
    if (item === "official" || item === "self") {
      unique.add(item);
    }
  }
  return STANCE_ORDER.filter((stance) => unique.has(stance));
}

export function normalizeVLiver(vliver: VLiver): VLiver {
  return {
    ...vliver,
    industryIds: Array.isArray(vliver.industryIds) ? vliver.industryIds : [],
    stances: normalizeStances(vliver.stances),
  };
}

export function hasStance(
  vliver: VLiver,
  stance: AffiliationStance,
): boolean {
  return normalizeStances(vliver.stances).includes(stance);
}

export function vliversWithStance(
  vlivers: VLiver[],
  stance: AffiliationStance,
): VLiver[] {
  return vlivers.filter((vliver) => hasStance(vliver, stance));
}

export function stanceLabels(vliver: VLiver): string[] {
  return normalizeStances(vliver.stances).map((stance) => STANCE_LABELS[stance]);
}

export function isAffiliationStance(value: string): value is AffiliationStance {
  return VALID_STANCES.has(value as AffiliationStance);
}

export function getIndustries(): Industry[] {
  return [...industriesData.industries].sort((a, b) => a.order - b.order);
}

/** シード JSON のみ（テスト・バリデーション用） */
export function getSeedVLivers(): VLiver[] {
  return vliversData.vlivers.map((item) => normalizeVLiver(item));
}

/** 互換エイリアス。シードのみを返す。 */
export function getVLivers(): VLiver[] {
  return getSeedVLivers();
}

/**
 * シードと承認済み投稿をマージする。
 * 同じ xHandle（大小無視）はシードを優先し、承認側を落とす。
 */
export function mergeCatalogVLivers(
  seed: VLiver[],
  approved: VLiver[],
): VLiver[] {
  const handles = new Set(seed.map((item) => item.xHandle.toLowerCase()));
  const ids = new Set(seed.map((item) => item.id));
  const extras = approved.filter((item) => {
    if (handles.has(item.xHandle.toLowerCase())) {
      return false;
    }
    if (ids.has(item.id)) {
      return false;
    }
    return true;
  });
  return [...seed, ...extras].map((item) => normalizeVLiver(item));
}

export function getIndustryById(
  industries: Industry[],
  id: string,
): Industry | undefined {
  return industries.find((industry) => industry.id === id);
}

export function getIndustryNameMap(industries: Industry[]): Map<string, string> {
  return new Map(industries.map((industry) => [industry.id, industry.name]));
}

export function getAllTags(vlivers: VLiver[]): string[] {
  const tags = new Set<string>();
  for (const vliver of vlivers) {
    for (const tag of vliver.tags) {
      tags.add(tag);
    }
  }
  return [...tags].sort((a, b) => a.localeCompare(b, "ja"));
}

export function getAllPlatforms(vlivers: VLiver[]): Platform[] {
  const platforms = new Set<Platform>();
  for (const vliver of vlivers) {
    for (const platform of vliver.platforms) {
      platforms.add(platform);
    }
  }
  return [...platforms].sort();
}

export function countByIndustry(
  vlivers: VLiver[],
  industries: Industry[],
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const industry of industries) {
    counts.set(industry.id, 0);
  }
  for (const vliver of vlivers) {
    for (const industryId of vliver.industryIds) {
      counts.set(industryId, (counts.get(industryId) ?? 0) + 1);
    }
  }
  return counts;
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

export function matchesFilters(
  vliver: VLiver,
  filters: CatalogFilters,
  industryNames: Map<string, string>,
): boolean {
  if (filters.industryId && !vliver.industryIds.includes(filters.industryId)) {
    return false;
  }

  if (filters.tag && !vliver.tags.includes(filters.tag)) {
    return false;
  }

  if (filters.platform && !vliver.platforms.includes(filters.platform)) {
    return false;
  }

  const query = normalize(filters.query);
  if (!query) {
    return true;
  }

  const haystack = [
    vliver.name,
    vliver.nameReading ?? "",
    vliver.xHandle,
    vliver.summary,
    ...vliver.tags,
    ...vliver.collaborators,
    ...vliver.industryIds.map((id) => industryNames.get(id) ?? id),
    ...vliver.platforms,
    ...stanceLabels(vliver),
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(query);
}

export function filterVLivers(
  vlivers: VLiver[],
  filters: CatalogFilters,
  industries: Industry[],
): VLiver[] {
  const industryNames = getIndustryNameMap(industries);
  return vlivers.filter((vliver) =>
    matchesFilters(vliver, filters, industryNames),
  );
}

export const PLATFORM_LABELS: Record<Platform, string> = {
  x: "X",
  youtube: "YouTube",
  twitch: "Twitch",
  other: "その他",
};
