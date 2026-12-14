"use client";

import type { Industry } from "@/lib/types";

type IndustryMapProps = {
  industries: Industry[];
  counts: Map<string, number>;
  selectedId: string | null;
  onSelect: (industryId: string | null) => void;
};

export function IndustryMap({
  industries,
  counts,
  selectedId,
  onSelect,
}: IndustryMapProps) {
  return (
    <div className="industry-map" role="group" aria-label="業界マップ">
      {industries.map((industry) => {
        const pressed = selectedId === industry.id;
        return (
          <button
            key={industry.id}
            type="button"
            className="industry-chip"
            aria-pressed={pressed}
            onClick={() => onSelect(pressed ? null : industry.id)}
          >
            <strong>{industry.name}</strong>
            <span>{counts.get(industry.id) ?? 0} 人</span>
          </button>
        );
      })}
    </div>
  );
}
