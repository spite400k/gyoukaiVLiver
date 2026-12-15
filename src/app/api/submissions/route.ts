import { NextResponse } from "next/server";
import { getSeedVLivers } from "@/lib/catalog";
import {
  MAX_SUBMISSION_BODY_BYTES,
  readJsonBodyLimited,
} from "@/lib/request/body-limit";
import { clientIpKey } from "@/lib/request/client-ip";
import { checkRateLimit } from "@/lib/submission/rate-limit";
import type { SubmissionFormInput } from "@/lib/submission/types";
import { validateSubmissionInput } from "@/lib/submission/validation";
import { getSubmissionStore } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rate = checkRateLimit(`submit:${clientIpKey(request)}`);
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

  const parsed = await readJsonBodyLimited<SubmissionFormInput>(
    request,
    MAX_SUBMISSION_BODY_BYTES,
  );
  if (!parsed.ok) {
    return NextResponse.json(
      { ok: false, message: parsed.message },
      { status: parsed.status },
    );
  }
  const body = parsed.value;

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
