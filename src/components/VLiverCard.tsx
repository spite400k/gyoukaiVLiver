"use client";

import { PLATFORM_LABELS } from "@/lib/catalog";
import type { VLiver } from "@/lib/types";
import { StanceBadges } from "./StanceBadges";

type VLiverCardProps = {
  vliver: VLiver;
  industryLabels: string[];
  selected: boolean;
  onSelect: (id: string) => void;
};

export function VLiverCard({
  vliver,
  industryLabels,
  selected,
  onSelect,
}: VLiverCardProps) {
  return (
    <article
      className="vliver-card"
      data-selected={selected ? "true" : "false"}
      aria-current={selected ? "true" : undefined}
      onClick={() => onSelect(vliver.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(vliver.id);
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div>
        <h3>{vliver.name}</h3>
        <div className="handle">@{vliver.xHandle}</div>
      </div>
      <StanceBadges stances={vliver.stances} />
      <div className="meta-row">
        {industryLabels.map((label) => (
          <span key={label} className="meta-pill">
            {label}
          </span>
        ))}
      </div>
      <div className="tag-row">
        {vliver.tags.slice(0, 4).map((tag) => (
          <span key={tag} className="tag">
            {tag}
          </span>
        ))}
      </div>
      <div className="meta-row">
        {vliver.platforms.map((platform) => (
          <span key={platform} className="meta-pill">
            {PLATFORM_LABELS[platform]}
          </span>
        ))}
      </div>
    </article>
  );
}
