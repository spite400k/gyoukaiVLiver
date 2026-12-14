import industriesSeed from "../../data/industries.json";
import vliversSeed from "../../data/vlivers.json";
import type {
  CatalogFilters,
  Industry,
  IndustrySeed,
  Platform,
  VLiver,
  VLiverSeed,
} from "./types";

const industriesData = industriesSeed as IndustrySeed;
const vliversData = vliversSeed as VLiverSeed;

export function getIndustries(): Industry[] {
  return [...industriesData.industries].sort((a, b) => a.order - b.order);
}

export function getVLivers(): VLiver[] {
  return [...vliversData.vlivers];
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
