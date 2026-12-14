import { NextResponse } from "next/server";
import { getSeedVLivers } from "@/lib/catalog";
import { checkRateLimit } from "@/lib/submission/rate-limit";
import type { SubmissionFormInput } from "@/lib/submission/types";
import { validateSubmissionInput } from "@/lib/submission/validation";
import { getSubmissionStore } from "@/lib/storage";

export const runtime = "nodejs";

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "unknown";
}

export async function POST(request: Request) {
  const rate = checkRateLimit(`submit:${clientKey(request)}`);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        message: "送信が集中しています。しばらくしてから再度お試しください。",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)),
        },
      },
    );
  }

  let body: SubmissionFormInput;
  try {
    body = (await request.json()) as SubmissionFormInput;
  } catch {
    return NextResponse.json(
      { ok: false, message: "リクエスト形式が不正です。" },
      { status: 400 },
    );
  }

  // ハニーポット: 埋まっていたら成功風レスポンスを返して実データは作らない
  if (body.companyWebsite && body.companyWebsite.trim()) {
    return NextResponse.json({
      ok: true,
      message: "投稿を受け付けました。審査後に反映されます。",
    });
  }

  const store = getSubmissionStore();
  const existing = new Set([
    ...getSeedVLivers().map((item) => item.xHandle.toLowerCase()),
    ...(await store.listKnownHandles()),
  ]);

  const validated = validateSubmissionInput(body, {
    existingHandles: existing,
  });
  if (!validated.ok) {
    return NextResponse.json(
      { ok: false, issues: validated.issues },
      { status: 400 },
    );
  }

  const created = await store.create(validated.value);
  return NextResponse.json({
    ok: true,
    id: created.id,
    message: "投稿を受け付けました。審査後に反映されます。",
  });
}
