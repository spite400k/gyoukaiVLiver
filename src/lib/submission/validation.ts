import { getIndustries, getVLivers } from "@/lib/catalog";
import type {
  SubmissionFormInput,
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

export function knownHandles(): Set<string> {
  return new Set(getVLivers().map((item) => item.xHandle.toLowerCase()));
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

  if (!name) {
    issues.push({ field: "name", message: "名前は必須です。" });
  }

  const handle = extractXHandle(xUrl);
  if (!xUrl) {
    issues.push({ field: "xUrl", message: "X URLは必須です。" });
  } else if (!isHttpUrl(xUrl) || !handle) {
    issues.push({
      field: "xUrl",
      message: "X（Twitter）のプロフィールURL形式で入力してください。",
    });
  } else {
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
  } else if (!industryIds.has(industryId)) {
    issues.push({ field: "industryId", message: "不正な業界です。" });
  }

  if (!summary) {
    issues.push({ field: "summary", message: "説明は必須です。" });
  }

  if (!sourceUrl) {
    issues.push({ field: "sourceUrl", message: "出典URLは必須です。" });
  } else if (!isHttpUrl(sourceUrl)) {
    issues.push({
      field: "sourceUrl",
      message: "出典URLは http(s) 形式で入力してください。",
    });
  }

  if (platformUrl && !isHttpUrl(platformUrl)) {
    issues.push({
      field: "platformUrl",
      message: "配信プラットフォームURLは http(s) 形式で入力してください。",
    });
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
      collaborators: parseCollaborators(collaboratorsRaw),
      summary,
      sourceUrl,
      platformUrl: platformUrl || undefined,
    },
  };
}
