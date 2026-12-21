"use client";

import { PLATFORM_LABELS } from "@/lib/catalog";
import type { VLiver } from "@/lib/types";
import { StanceBadges } from "./StanceBadges";

type VLiverDetailProps = {
  vliver: VLiver;
  industryLabels: string[];
};

export function VLiverDetail({ vliver, industryLabels }: VLiverDetailProps) {
  return (
    <section className="panel detail" aria-live="polite">
      <div>
        <h2>{vliver.name}</h2>
        {vliver.nameReading ? <p>{vliver.nameReading}</p> : null}
      </div>
      <StanceBadges stances={vliver.stances} />
      <p>{vliver.summary}</p>
      <div className="meta-row">
        {industryLabels.map((label) => (
          <span key={label} className="meta-pill">
            {label}
          </span>
        ))}
      </div>
      <div>
        <strong>コラボ・関係先</strong>
        <div className="tag-row" style={{ marginTop: "0.45rem" }}>
          {vliver.collaborators.map((item) => (
            <span key={item} className="tag">
              {item}
            </span>
          ))}
        </div>
      </div>
      <div>
        <strong>タグ</strong>
        <div className="tag-row" style={{ marginTop: "0.45rem" }}>
          {vliver.tags.map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
        </div>
      </div>
      <div>
        <strong>プラットフォーム</strong>
        <div className="meta-row" style={{ marginTop: "0.45rem" }}>
          {vliver.platforms.map((platform) => (
            <span key={platform} className="meta-pill">
              {PLATFORM_LABELS[platform]}
            </span>
          ))}
        </div>
      </div>
      <div className="detail-actions">
        <a
          className="button"
          href={vliver.xUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Xで見る (@{vliver.xHandle})
        </a>
      </div>
      {vliver.sources && vliver.sources.length > 0 ? (
        <div>
          <strong>出典</strong>
          <ul style={{ marginTop: "0.45rem", paddingLeft: "1.2rem" }}>
            {vliver.sources.map((source) => (
              <li key={source}>
                <a href={source} target="_blank" rel="noopener noreferrer">
                  {source}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {vliver.geo ? (
        <p>地理情報: {vliver.geo.label ?? `${vliver.geo.lat}, ${vliver.geo.lng}`}</p>
      ) : (
        <p>地理マップ連携は未対応（将来拡張用フィールドのみ用意）。</p>
      )}
    </section>
  );
}
