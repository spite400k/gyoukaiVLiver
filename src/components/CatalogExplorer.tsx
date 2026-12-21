"use client";

import { useMemo, useState } from "react";
import {
  countByIndustry,
  filterVLivers,
  getAllPlatforms,
  getAllTags,
  getIndustryNameMap,
  vliversWithStance,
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

function CatalogGrid({
  items,
  industryNames,
  selectedId,
  onSelect,
  emptyText,
}: {
  items: VLiver[];
  industryNames: Map<string, string>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  emptyText: string;
}) {
  if (items.length === 0) {
    return <p className="empty">{emptyText}</p>;
  }

  return (
    <div className="vliver-grid">
      {items.map((vliver) => (
        <VLiverCard
          key={vliver.id}
          vliver={vliver}
          industryLabels={vliver.industryIds.map(
            (id) => industryNames.get(id) ?? id,
          )}
          selected={selectedId === vliver.id}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

export function CatalogExplorer({ industries, vlivers }: CatalogExplorerProps) {
  const [query, setQuery] = useState("");
  const [selfIndustryId, setSelfIndustryId] = useState<string | null>(null);
  const [officialIndustryId, setOfficialIndustryId] = useState<string | null>(
    null,
  );
  const [tag, setTag] = useState<string | null>(null);
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    vlivers.find((item) => item.stances.includes("self"))?.id ??
      vlivers[0]?.id ??
      null,
  );

  const industryNames = useMemo(
    () => getIndustryNameMap(industries),
    [industries],
  );
  const selfPool = useMemo(
    () => vliversWithStance(vlivers, "self"),
    [vlivers],
  );
  const officialPool = useMemo(
    () => vliversWithStance(vlivers, "official"),
    [vlivers],
  );
  const unlabeledPool = useMemo(
    () => vlivers.filter((item) => item.stances.length === 0),
    [vlivers],
  );
  const selfCounts = useMemo(
    () => countByIndustry(selfPool, industries),
    [selfPool, industries],
  );
  const officialCounts = useMemo(
    () => countByIndustry(officialPool, industries),
    [officialPool, industries],
  );
  const tags = useMemo(() => getAllTags(vlivers), [vlivers]);
  const platforms = useMemo(() => getAllPlatforms(vlivers), [vlivers]);

  const selfFiltered = useMemo(
    () =>
      filterVLivers(
        selfPool,
        { query, industryId: selfIndustryId, tag, platform },
        industries,
      ),
    [selfPool, query, selfIndustryId, tag, platform, industries],
  );
  const officialFiltered = useMemo(
    () =>
      filterVLivers(
        officialPool,
        { query, industryId: officialIndustryId, tag, platform },
        industries,
      ),
    [officialPool, query, officialIndustryId, tag, platform, industries],
  );
  const unlabeledFiltered = useMemo(
    () =>
      filterVLivers(
        unlabeledPool,
        { query, industryId: null, tag, platform },
        industries,
      ),
    [unlabeledPool, query, tag, platform, industries],
  );

  const visible = [...selfFiltered, ...officialFiltered, ...unlabeledFiltered];
  const selected =
    visible.find((item) => item.id === selectedId) ??
    selfFiltered[0] ??
    officialFiltered[0] ??
    unlabeledFiltered[0] ??
    null;

  return (
    <div>
      <section className="section panel" id="search">
        <h2 className="section-title">探す</h2>
        <p className="section-note">
          名前・業界・タグ・活動プラットフォーム・公認／自認で検索できます。自認と公認は別の枠に表示されます。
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
      </section>

      <section className="section panel" id="industry-map">
        <h2 className="section-title">自認の業界マップ</h2>
        <p className="section-note">
          業界を自認するVライバーを探す主軸です。業界を選ぶと自認の一覧だけが絞り込めます。もう一度押すと解除されます。
        </p>
        <IndustryMap
          industries={industries}
          counts={selfCounts}
          selectedId={selfIndustryId}
          onSelect={setSelfIndustryId}
          label="自認の業界マップ"
        />
      </section>

      <section className="section panel" id="catalog">
        <h2 className="section-title">自認の一覧</h2>
        <p className="section-note">
          業界を自認する人を先に応援するための一覧です。公認も兼ねる人は、両方のラベルが付きます。
        </p>
        <div className="result-meta">
          <span>{selfFiltered.length} 件表示</span>
          {selfIndustryId ? (
            <span>業界: {industryNames.get(selfIndustryId)}</span>
          ) : (
            <span>業界: すべて</span>
          )}
        </div>
        <CatalogGrid
          items={selfFiltered}
          industryNames={industryNames}
          selectedId={selected?.id ?? null}
          onSelect={setSelectedId}
          emptyText="条件に一致する自認のVライバーが見つかりませんでした。"
        />
      </section>

      <section className="section panel stance-official-panel" id="official-catalog">
        <h2 className="section-title">公認の業界マップ</h2>
        <p className="section-note">
          企業・自治体・公式などから公認されたVライバーは別枠で残します。自認の一覧とは分けて探せます。
        </p>
        <IndustryMap
          industries={industries}
          counts={officialCounts}
          selectedId={officialIndustryId}
          onSelect={setOfficialIndustryId}
          label="公認の業界マップ"
        />
        <h2 className="section-title" style={{ marginTop: "1.25rem" }}>
          公認の一覧
        </h2>
        <div className="result-meta">
          <span>{officialFiltered.length} 件表示</span>
          {officialIndustryId ? (
            <span>業界: {industryNames.get(officialIndustryId)}</span>
          ) : (
            <span>業界: すべて</span>
          )}
        </div>
        <CatalogGrid
          items={officialFiltered}
          industryNames={industryNames}
          selectedId={selected?.id ?? null}
          onSelect={setSelectedId}
          emptyText="条件に一致する公認のVライバーが見つかりませんでした。"
        />
      </section>

      {unlabeledFiltered.length > 0 ? (
        <section className="section panel" id="unlabeled-catalog">
          <h2 className="section-title">区分の根拠が足りない掲載</h2>
          <p className="section-note">
            公開情報だけでは自認とも公認とも判断できない人です。事務所所属やゲーム配信だけでは、業界の自認にもゲーム公認にもしていません。
          </p>
          <div className="result-meta">
            <span>{unlabeledFiltered.length} 件表示</span>
          </div>
          <CatalogGrid
            items={unlabeledFiltered}
            industryNames={industryNames}
            selectedId={selected?.id ?? null}
            onSelect={setSelectedId}
            emptyText="条件に一致する掲載はありません。"
          />
        </section>
      ) : null}

      {selected ? (
        <VLiverDetail
          vliver={selected}
          industryLabels={selected.industryIds.map(
            (id) => industryNames.get(id) ?? id,
          )}
        />
      ) : (
        <p className="empty">条件に一致するVライバーが見つかりませんでした。</p>
      )}
    </div>
  );
}
