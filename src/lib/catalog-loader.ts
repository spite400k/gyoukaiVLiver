import {
  getIndustries,
  getSeedVLivers,
  mergeCatalogVLivers,
  normalizeVLiver,
} from "@/lib/catalog";
import { getSubmissionStore } from "@/lib/storage";
import type { Industry, VLiver } from "@/lib/types";

export async function loadCatalog(): Promise<{
  industries: Industry[];
  vlivers: VLiver[];
}> {
  const industries = getIndustries();
  const seed = getSeedVLivers();
  let approved: VLiver[] = [];
  try {
    approved = (await getSubmissionStore().listApprovedVLivers()).map((item) =>
      normalizeVLiver(item),
    );
  } catch {
    // ストレージ未初期化時はシードのみで続行
    approved = [];
  }
  return {
    industries,
    vlivers: mergeCatalogVLivers(seed, approved),
  };
}
