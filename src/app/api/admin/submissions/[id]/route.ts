import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  MAX_ADMIN_PATCH_BODY_BYTES,
  readJsonBodyLimited,
} from "@/lib/request/body-limit";
import type { SubmissionUpdateInput } from "@/lib/submission/types";
import { validateSubmissionUpdate } from "@/lib/submission/validation";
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

  const parsed = await readJsonBodyLimited<SubmissionUpdateInput>(
    request,
    MAX_ADMIN_PATCH_BODY_BYTES,
  );
  if (!parsed.ok) {
    return NextResponse.json(
      { ok: false, message: parsed.message },
      { status: parsed.status },
    );
  }
  const patch = parsed.value;

  const validated = validateSubmissionUpdate(patch);
  if (!validated.ok) {
    return NextResponse.json(
      { ok: false, issues: validated.issues },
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
