import {
  getIndustries,
  getVLivers,
  isAffiliationStance,
  normalizeStances,
} from "@/lib/catalog";
import type { AffiliationStance } from "@/lib/types";
import { FIELD_LIMITS } from "./limits";
import type {
  SubmissionFormInput,
  SubmissionUpdateInput,
  ValidationIssue,
  ValidationResult,
} from "./types";

const X_HOSTS = new Set(["x.com", "www.x.com", "twitter.com", "www.twitter.com"]);

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function extractXHandle(xUrl: string): string | null {
  try {
    const url = new URL(xUrl.trim());
    if (!X_HOSTS.has(url.hostname.toLowerCase())) {
      return null;
    }
    const parts = url.pathname.split("/").filter(Boolean);
    const handle = parts[0]?.replace(/^@/, "") ?? "";
    if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) {
      return null;
    }
    return handle;
  } catch {
    return null;
  }
}

export function normalizeXUrl(xUrl: string, handle: string): string {
  void xUrl;
  return `https://x.com/${handle}`;
}

export function parseCollaborators(raw: string): string[] {
  return raw
    .split(/[,、\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parseStances(value: unknown): AffiliationStance[] {
  return normalizeStances(value);
}

function validateStances(
  issues: ValidationIssue[],
  value: unknown,
  options?: { required?: boolean },
): AffiliationStance[] {
  const required = options?.required ?? false;
  if (value === undefined || value === null) {
    if (required) {
      issues.push({
        field: "stances",
        message: "公認または自認を1つ以上選んでください。",
      });
    }
    return [];
  }
  if (!Array.isArray(value)) {
    issues.push({
      field: "stances",
      message: "公認・自認の形式が不正です。",
    });
    return [];
  }
  for (const item of value) {
    if (typeof item !== "string" || !isAffiliationStance(item)) {
      issues.push({
        field: "stances",
        message: "公認・自認以外の区分は指定できません。",
      });
      return [];
    }
  }
  const stances = parseStances(value);
  if (required && stances.length === 0) {
    issues.push({
      field: "stances",
      message: "公認または自認を1つ以上選んでください。",
    });
  }
  return stances;
}

export function knownHandles(): Set<string> {
  return new Set(getVLivers().map((item) => item.xHandle.toLowerCase()));
}

function pushTooLong(
  issues: ValidationIssue[],
  field: string,
  value: string,
  max: number,
  label: string,
): void {
  if (value.length > max) {
    issues.push({
      field,
      message: `${label}は${max}文字以内で入力してください。`,
    });
  }
}

function validateCollaboratorsList(
  issues: ValidationIssue[],
  collaborators: string[],
): void {
  if (collaborators.length > FIELD_LIMITS.maxCollaborators) {
    issues.push({
      field: "collaborators",
      message: `関連人物・組織は${FIELD_LIMITS.maxCollaborators}件以内にしてください。`,
    });
  }
  for (const item of collaborators) {
    if (item.length > FIELD_LIMITS.collaboratorItem) {
      issues.push({
        field: "collaborators",
        message: `関連人物・組織の各項目は${FIELD_LIMITS.collaboratorItem}文字以内にしてください。`,
      });
      break;
    }
  }
}

export function validateSubmissionInput(
  input: SubmissionFormInput,
  options?: {
    existingHandles?: Set<string>;
    /** 編集時に自分自身のハンドルを許可する */
    allowHandle?: string;
  },
): ValidationResult {
  const issues: ValidationIssue[] = [];
  const name = input.name?.trim() ?? "";
  const xUrl = input.xUrl?.trim() ?? "";
  const industryId = input.industryId?.trim() ?? "";
  const industryOther = input.industryOther?.trim() ?? "";
  const summary = input.summary?.trim() ?? "";
  const sourceUrl = input.sourceUrl?.trim() ?? "";
  const platformUrl = input.platformUrl?.trim() ?? "";
  const collaboratorsRaw = input.collaborators?.trim() ?? "";
  const stances = validateStances(issues, input.stances, { required: true });

  if (!name) {
    issues.push({ field: "name", message: "名前は必須です。" });
  }
  pushTooLong(issues, "name", name, FIELD_LIMITS.name, "名前");

  const handle = extractXHandle(xUrl);
  if (!xUrl) {
    issues.push({ field: "xUrl", message: "X URLは必須です。" });
  } else if (!isHttpUrl(xUrl) || !handle) {
    issues.push({
      field: "xUrl",
      message: "X（Twitter）のプロフィールURL形式で入力してください。",
    });
  } else {
    pushTooLong(issues, "xUrl", xUrl, FIELD_LIMITS.url, "X URL");
    const handles = options?.existingHandles ?? knownHandles();
    const allow = options?.allowHandle?.toLowerCase();
    if (
      handles.has(handle.toLowerCase()) &&
      handle.toLowerCase() !== allow
    ) {
      issues.push({
        field: "xUrl",
        message: "このXハンドルはすでに登録されています。",
      });
    }
  }

  const industryIds = new Set(getIndustries().map((item) => item.id));
  if (!industryId) {
    issues.push({ field: "industryId", message: "業界を選択してください。" });
  } else if (industryId === "other") {
    if (!industryOther) {
      issues.push({
        field: "industryOther",
        message: "「その他」を選んだ場合は業界名を入力してください。",
      });
    }
    pushTooLong(
      issues,
      "industryOther",
      industryOther,
      FIELD_LIMITS.industryOther,
      "業界名",
    );
  } else if (!industryIds.has(industryId)) {
    issues.push({ field: "industryId", message: "不正な業界です。" });
  }

  if (!summary) {
    issues.push({ field: "summary", message: "説明は必須です。" });
  }
  pushTooLong(issues, "summary", summary, FIELD_LIMITS.summary, "説明");

  pushTooLong(
    issues,
    "collaborators",
    collaboratorsRaw,
    FIELD_LIMITS.collaboratorsRaw,
    "関連人物・組織",
  );
  const collaborators = parseCollaborators(collaboratorsRaw);
  validateCollaboratorsList(issues, collaborators);

  if (!sourceUrl) {
    issues.push({ field: "sourceUrl", message: "出典URLは必須です。" });
  } else if (!isHttpUrl(sourceUrl)) {
    issues.push({
      field: "sourceUrl",
      message: "出典URLは http(s) 形式で入力してください。",
    });
  } else {
    pushTooLong(issues, "sourceUrl", sourceUrl, FIELD_LIMITS.url, "出典URL");
  }

  if (platformUrl) {
    if (!isHttpUrl(platformUrl)) {
      issues.push({
        field: "platformUrl",
        message: "配信プラットフォームURLは http(s) 形式で入力してください。",
      });
    } else {
      pushTooLong(
        issues,
        "platformUrl",
        platformUrl,
        FIELD_LIMITS.url,
        "配信プラットフォームURL",
      );
    }
  }

  if (issues.length > 0 || !handle) {
    return { ok: false, issues };
  }

  return {
    ok: true,
    value: {
      name,
      xHandle: handle,
      xUrl: normalizeXUrl(xUrl, handle),
      industryId,
      industryOther: industryId === "other" ? industryOther : undefined,
      collaborators,
      summary,
      sourceUrl,
      platformUrl: platformUrl || undefined,
      stances,
    },
  };
}

/**
 * 管理画面の部分更新用。設定されたフィールドだけを検証する。
 */
export function validateSubmissionUpdate(
  patch: SubmissionUpdateInput,
): { ok: true } | { ok: false; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];

  if (patch.name !== undefined) {
    const name = patch.name.trim();
    if (!name) {
      issues.push({ field: "name", message: "名前は必須です。" });
    }
    pushTooLong(issues, "name", name, FIELD_LIMITS.name, "名前");
  }

  if (patch.xUrl !== undefined) {
    const xUrl = patch.xUrl.trim();
    const handle = extractXHandle(xUrl);
    if (!isHttpUrl(xUrl) || !handle) {
      issues.push({
        field: "xUrl",
        message: "X（Twitter）のプロフィールURL形式で入力してください。",
      });
    } else {
      pushTooLong(issues, "xUrl", xUrl, FIELD_LIMITS.url, "X URL");
    }
  }

  if (patch.industryOther !== undefined) {
    pushTooLong(
      issues,
      "industryOther",
      patch.industryOther.trim(),
      FIELD_LIMITS.industryOther,
      "業界名",
    );
  }

  if (patch.summary !== undefined) {
    const summary = patch.summary.trim();
    if (!summary) {
      issues.push({ field: "summary", message: "説明は必須です。" });
    }
    pushTooLong(issues, "summary", summary, FIELD_LIMITS.summary, "説明");
  }

  if (patch.sourceUrl !== undefined) {
    const sourceUrl = patch.sourceUrl.trim();
    if (!sourceUrl) {
      issues.push({ field: "sourceUrl", message: "出典URLは必須です。" });
    } else if (!isHttpUrl(sourceUrl)) {
      issues.push({
        field: "sourceUrl",
        message: "出典URLは http(s) 形式で入力してください。",
      });
    } else {
      pushTooLong(issues, "sourceUrl", sourceUrl, FIELD_LIMITS.url, "出典URL");
    }
  }

  if (patch.platformUrl !== undefined && patch.platformUrl !== null) {
    const platformUrl = patch.platformUrl.trim();
    if (platformUrl) {
      if (!isHttpUrl(platformUrl)) {
        issues.push({
          field: "platformUrl",
          message: "配信プラットフォームURLは http(s) 形式で入力してください。",
        });
      } else {
        pushTooLong(
          issues,
          "platformUrl",
          platformUrl,
          FIELD_LIMITS.url,
          "配信プラットフォームURL",
        );
      }
    }
  }

  if (patch.collaborators !== undefined) {
    if (typeof patch.collaborators === "string") {
      pushTooLong(
        issues,
        "collaborators",
        patch.collaborators.trim(),
        FIELD_LIMITS.collaboratorsRaw,
        "関連人物・組織",
      );
      validateCollaboratorsList(
        issues,
        parseCollaborators(patch.collaborators),
      );
    } else {
      validateCollaboratorsList(issues, patch.collaborators);
    }
  }

  if (patch.stances !== undefined) {
    validateStances(issues, patch.stances, { required: false });
  }

  if (patch.adminNote !== undefined && patch.adminNote !== null) {
    pushTooLong(
      issues,
      "adminNote",
      patch.adminNote,
      FIELD_LIMITS.adminNote,
      "管理メモ",
    );
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }
  return { ok: true };
}
