import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import type { SubmissionStatus } from "@/lib/submission/types";
import { getSubmissionStore } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) {
    return unauthorized;
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") as SubmissionStatus | null;
  const allowed: SubmissionStatus[] = ["pending", "approved", "rejected"];
  const filter =
    status && allowed.includes(status) ? status : undefined;

  const items = await getSubmissionStore().list(filter);
  return NextResponse.json({ ok: true, items });
}
