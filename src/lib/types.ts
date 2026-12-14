/** 将来の地理マップ拡張用。MVPでは常に null を想定。 */
export type GeoPoint = {
  lat: number;
  lng: number;
  label?: string;
};

export type Industry = {
  id: string;
  name: string;
  description: string;
  parentId: string | null;
  order: number;
};

export type Platform = "x" | "youtube" | "twitch" | "other";

export type VLiver = {
  id: string;
  name: string;
  nameReading?: string;
  xHandle: string;
  xUrl: string;
  industryIds: string[];
  collaborators: string[];
  tags: string[];
  platforms: Platform[];
  summary: string;
  /** 公開情報の出典URL（任意）。 */
  sources?: string[];
  /** 地理マップ拡張用。未対応時は null。 */
  geo: GeoPoint | null;
};

export type IndustrySeed = {
  industries: Industry[];
};

export type VLiverSeed = {
  vlivers: VLiver[];
};

export type CatalogFilters = {
  query: string;
  industryId: string | null;
  tag: string | null;
  platform: Platform | null;
};
