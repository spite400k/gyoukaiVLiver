import { NextResponse } from "next/server";
import { getAdminPassword, verifyAdminPassword } from "@/lib/auth/password";
import { setAdminSessionCookie } from "@/lib/auth/session";
import { clientIpKey } from "@/lib/request/client-ip";
import { checkRateLimit } from "@/lib/submission/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rate = checkRateLimit(
    `admin-login:${clientIpKey(request)}`,
    Date.now(),
    {
      windowMs: 60_000,
      max: 10,
    },
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, message: "ログイン試行が多すぎます。" },
      { status: 429 },
    );
  }

  if (!getAdminPassword()) {
    return NextResponse.json(
      {
        ok: false,
        message: "ADMIN_PASSWORD が未設定です。.env を確認してください。",
      },
      { status: 503 },
    );
  }

  let password = "";
  try {
    const body = (await request.json()) as { password?: string };
    password = body.password ?? "";
  } catch {
    return NextResponse.json(
      { ok: false, message: "リクエスト形式が不正です。" },
      { status: 400 },
    );
  }

  if (!verifyAdminPassword(password)) {
    return NextResponse.json(
      { ok: false, message: "パスワードが正しくありません。" },
      { status: 401 },
    );
  }

  const ok = await setAdminSessionCookie();
  if (!ok) {
    return NextResponse.json(
      { ok: false, message: "セッションを開始できませんでした。" },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
