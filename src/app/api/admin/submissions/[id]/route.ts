import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import type { SubmissionUpdateInput } from "@/lib/submission/types";
import { getSubmissionStore } from "@/lib/storage";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const unauthorized = await requireAdmin();
  if (unauthorized) {
    return unauthorized;
  }
  const { id } = await context.params;
  const item = await getSubmissionStore().getById(id);
  if (!item) {
    return NextResponse.json(
      { ok: false, message: "投稿が見つかりません。" },
      { status: 404 },
    );
  }
  return NextResponse.json({ ok: true, item });
}

export async function PATCH(request: Request, context: RouteContext) {
  const unauthorized = await requireAdmin();
  if (unauthorized) {
    return unauthorized;
  }
  const { id } = await context.params;

  let patch: SubmissionUpdateInput;
  try {
    patch = (await request.json()) as SubmissionUpdateInput;
  } catch {
    return NextResponse.json(
      { ok: false, message: "リクエスト形式が不正です。" },
      { status: 400 },
    );
  }

  try {
    const item = await getSubmissionStore().update(id, patch);
    if (!item) {
      return NextResponse.json(
        { ok: false, message: "投稿が見つかりません。" },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true, item });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "更新に失敗しました。";
    return NextResponse.json({ ok: false, message }, { status: 400 });
  }
}
