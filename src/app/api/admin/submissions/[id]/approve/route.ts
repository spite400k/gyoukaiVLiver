import { NextResponse } from "next/server";
import { getIndustries, getSeedVLivers } from "@/lib/catalog";
import { requireAdmin } from "@/lib/auth/require-admin";
import { submissionToVLiver } from "@/lib/submission/approve";
import type { AffiliationStance, Platform } from "@/lib/types";
import { getSubmissionStore } from "@/lib/storage";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type ApproveBody = {
  industryIds?: string[];
  tags?: string[];
  platforms?: Platform[];
  stances?: AffiliationStance[];
  adminNote?: string;
};

export async function POST(request: Request, context: RouteContext) {
  const unauthorized = await requireAdmin();
  if (unauthorized) {
    return unauthorized;
  }

  const { id } = await context.params;
  const store = getSubmissionStore();
  const submission = await store.getById(id);
  if (!submission) {
    return NextResponse.json(
      { ok: false, message: "投稿が見つかりません。" },
      { status: 404 },
    );
  }

  let body: ApproveBody = {};
  try {
    const text = await request.text();
    if (text.trim()) {
      body = JSON.parse(text) as ApproveBody;
    }
  } catch {
    return NextResponse.json(
      { ok: false, message: "リクエスト形式が不正です。" },
      { status: 400 },
    );
  }

  const industryIds =
    body.industryIds && body.industryIds.length > 0
      ? body.industryIds
      : submission.industryId === "other"
        ? []
        : [submission.industryId];

  const knownIndustries = new Set(getIndustries().map((item) => item.id));
  if (
    industryIds.length === 0 ||
    industryIds.some((item) => !knownIndustries.has(item))
  ) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "承認には既存の業界IDの指定が必要です。「その他」投稿は管理画面で業界を割り当ててください。",
      },
      { status: 400 },
    );
  }

  const seedHandles = new Set(
    getSeedVLivers().map((item) => item.xHandle.toLowerCase()),
  );
  if (seedHandles.has(submission.xHandle.toLowerCase())) {
    return NextResponse.json(
      {
        ok: false,
        message: "このハンドルはシードデータに既に存在するため承認できません。",
      },
      { status: 409 },
    );
  }

  try {
    const approvedVLiver = submissionToVLiver(submission, {
      industryIds,
      tags: body.tags,
      platforms: body.platforms,
      stances: body.stances ?? submission.stances,
    });
    const item = await store.setStatus(id, "approved", {
      approvedVLiver,
      adminNote: body.adminNote,
    });
    return NextResponse.json({ ok: true, item });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "承認に失敗しました。";
    return NextResponse.json({ ok: false, message }, { status: 400 });
  }
}
