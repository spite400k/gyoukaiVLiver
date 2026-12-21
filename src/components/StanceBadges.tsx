import { STANCE_LABELS, normalizeStances } from "@/lib/catalog";
import type { AffiliationStance } from "@/lib/types";

type StanceBadgesProps = {
  stances: AffiliationStance[] | undefined;
};

export function StanceBadges({ stances }: StanceBadgesProps) {
  const labels = normalizeStances(stances);
  if (labels.length === 0) {
    return (
      <div className="meta-row" aria-label="区分">
        <span className="meta-pill stance-pill stance-pill-none">区分なし</span>
      </div>
    );
  }

  return (
    <div className="meta-row" aria-label="区分">
      {labels.map((stance) => (
        <span
          key={stance}
          className={`meta-pill stance-pill stance-pill-${stance}`}
        >
          {STANCE_LABELS[stance]}
        </span>
      ))}
    </div>
  );
}
