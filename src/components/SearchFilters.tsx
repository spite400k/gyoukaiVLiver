"use client";

import { PLATFORM_LABELS } from "@/lib/catalog";
import type { Platform } from "@/lib/types";

type SearchFiltersProps = {
  query: string;
  tag: string | null;
  platform: Platform | null;
  tags: string[];
  platforms: Platform[];
  onQueryChange: (value: string) => void;
  onTagChange: (value: string | null) => void;
  onPlatformChange: (value: Platform | null) => void;
};

export function SearchFilters({
  query,
  tag,
  platform,
  tags,
  platforms,
  onQueryChange,
  onTagChange,
  onPlatformChange,
}: SearchFiltersProps) {
  return (
    <div className="filters">
      <div className="filters-row">
        <div className="field">
          <label htmlFor="search-query">キーワード</label>
          <input
            id="search-query"
            type="search"
            placeholder="名前・業界・タグ・プラットフォーム"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="filter-tag">タグ</label>
          <select
            id="filter-tag"
            value={tag ?? ""}
            onChange={(event) =>
              onTagChange(event.target.value ? event.target.value : null)
            }
          >
            <option value="">すべて</option>
            {tags.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-platform">プラットフォーム</label>
          <select
            id="filter-platform"
            value={platform ?? ""}
            onChange={(event) =>
              onPlatformChange(
                event.target.value ? (event.target.value as Platform) : null,
              )
            }
          >
            <option value="">すべて</option>
            {platforms.map((item) => (
              <option key={item} value={item}>
                {PLATFORM_LABELS[item]}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
