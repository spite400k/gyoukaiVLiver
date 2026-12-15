/** 投稿・管理編集で共有するフィールド長上限 */
export const FIELD_LIMITS = {
  name: 80,
  industryOther: 80,
  summary: 2_000,
  collaboratorsRaw: 500,
  collaboratorItem: 80,
  maxCollaborators: 20,
  url: 2_048,
  adminNote: 1_000,
} as const;
