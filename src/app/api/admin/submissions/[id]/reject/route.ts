import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getSubmissionStore } from "@/lib/storage";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const unauthorized = await requireAdmin();
  if (unauthorized) {
    return unauthorized;
  }

  const { id } = await context.params;
  let adminNote: string | undefined;
  try {
    const text = await request.text();
    if (text.trim()) {
      const body = JSON.parse(text) as { adminNote?: string };
      adminNote = body.adminNote;
    }
  } catch {
    return NextResponse.json(
      { ok: false, message: "リクエスト形式が不正です。" },
      { status: 400 },
    );
  }

  const item = await getSubmissionStore().setStatus(id, "rejected", {
    adminNote,
  });
  if (!item) {
    return NextResponse.json(
      { ok: false, message: "投稿が見つかりません。" },
      { status: 404 },
    );
  }
  return NextResponse.json({ ok: true, item });
}
