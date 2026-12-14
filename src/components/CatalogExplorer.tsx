"use client";

import { useMemo, useState } from "react";
import {
  countByIndustry,
  filterVLivers,
  getAllPlatforms,
  getAllTags,
  getIndustryNameMap,
} from "@/lib/catalog";
import type { Industry, Platform, VLiver } from "@/lib/types";
import { IndustryMap } from "./IndustryMap";
import { SearchFilters } from "./SearchFilters";
import { VLiverCard } from "./VLiverCard";
import { VLiverDetail } from "./VLiverDetail";

type CatalogExplorerProps = {
  industries: Industry[];
  vlivers: VLiver[];
};

export function CatalogExplorer({ industries, vlivers }: CatalogExplorerProps) {
  const [query, setQuery] = useState("");
  const [industryId, setIndustryId] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    vlivers[0]?.id ?? null,
  );

  const industryNames = useMemo(
    () => getIndustryNameMap(industries),
    [industries],
  );
  const counts = useMemo(
    () => countByIndustry(vlivers, industries),
    [vlivers, industries],
  );
  const tags = useMemo(() => getAllTags(vlivers), [vlivers]);
  const platforms = useMemo(() => getAllPlatforms(vlivers), [vlivers]);

  const filtered = useMemo(
    () =>
      filterVLivers(
        vlivers,
        { query, industryId, tag, platform },
        industries,
      ),
    [vlivers, query, industryId, tag, platform, industries],
  );

  const selected =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div>
      <section className="section panel" id="industry-map">
        <h2 className="section-title">業界マップ</h2>
        <p className="section-note">
          業界を選ぶと該当するVライバーに絞り込めます。もう一度押すと解除されます。
        </p>
        <IndustryMap
          industries={industries}
          counts={counts}
          selectedId={industryId}
          onSelect={setIndustryId}
        />
      </section>

      <section className="section panel" id="catalog">
        <h2 className="section-title">探す</h2>
        <p className="section-note">
          名前・業界・タグ・活動プラットフォームで検索・絞り込みできます。
        </p>
        <SearchFilters
          query={query}
          tag={tag}
          platform={platform}
          tags={tags}
          platforms={platforms}
          onQueryChange={setQuery}
          onTagChange={setTag}
          onPlatformChange={setPlatform}
        />

        <div className="result-meta">
          <span>{filtered.length} 件表示</span>
          {industryId ? (
            <span>業界: {industryNames.get(industryId)}</span>
          ) : (
            <span>業界: すべて</span>
          )}
        </div>

        {filtered.length === 0 ? (
          <p className="empty">条件に一致するVライバーが見つかりませんでした。</p>
        ) : (
          <div className="vliver-grid">
            {filtered.map((vliver) => (
              <VLiverCard
                key={vliver.id}
                vliver={vliver}
                industryLabels={vliver.industryIds.map(
                  (id) => industryNames.get(id) ?? id,
                )}
                selected={selected?.id === vliver.id}
                onSelect={(id) => setSelectedId(id)}
              />
            ))}
          </div>
        )}

        {selected ? (
          <VLiverDetail
            vliver={selected}
            industryLabels={selected.industryIds.map(
              (id) => industryNames.get(id) ?? id,
            )}
          />
        ) : null}
      </section>
    </div>
  );
}
