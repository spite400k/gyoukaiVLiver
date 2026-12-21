import type { AffiliationStance, Platform, VLiver } from "@/lib/types";

export type SubmissionStatus = "pending" | "approved" | "rejected";

/** 投稿フォームから受け取る生データ */
export type SubmissionFormInput = {
  name: string;
  xUrl: string;
  industryId: string;
  industryOther?: string;
  collaborators: string;
  summary: string;
  sourceUrl: string;
  platformUrl?: string;
  /** 公認・自認。少なくとも一方。 */
  stances?: AffiliationStance[] | string[];
  /** ハニーポット。人間は空のまま。 */
  companyWebsite?: string;
};

export type SubmissionRecord = {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: SubmissionStatus;
  name: string;
  xHandle: string;
  xUrl: string;
  industryId: string;
  industryOther?: string;
  collaborators: string[];
  summary: string;
  sourceUrl: string;
  platformUrl?: string;
  stances: AffiliationStance[];
  /** 承認時に生成したシード形式。approved のとき必須。 */
  approvedVLiver?: VLiver;
  /** 管理画面でのメモ（任意） */
  adminNote?: string;
};

export type SubmissionUpdateInput = {
  name?: string;
  xUrl?: string;
  industryId?: string;
  industryOther?: string;
  collaborators?: string[] | string;
  summary?: string;
  sourceUrl?: string;
  platformUrl?: string | null;
  stances?: AffiliationStance[] | string[];
  adminNote?: string | null;
  /** 承認時に上書き可能なプラットフォーム配列 */
  platforms?: Platform[];
  tags?: string[];
};

export type ValidationIssue = {
  field: string;
  message: string;
};

export type ValidationResult =
  | { ok: true; value: Omit<SubmissionRecord, "id" | "createdAt" | "updatedAt" | "status" | "approvedVLiver" | "adminNote"> }
  | { ok: false; issues: ValidationIssue[] };
