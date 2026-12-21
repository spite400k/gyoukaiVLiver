"use client";

import type { Industry } from "@/lib/types";

type IndustryMapProps = {
  industries: Industry[];
  counts: Map<string, number>;
  selectedId: string | null;
  onSelect: (industryId: string | null) => void;
  label?: string;
};

export function IndustryMap({
  industries,
  counts,
  selectedId,
  onSelect,
  label = "業界マップ",
}: IndustryMapProps) {
  return (
    <div className="industry-map" role="group" aria-label={label}>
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
