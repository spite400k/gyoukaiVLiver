import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "./session";

export async function requireAdmin(): Promise<NextResponse | null> {
  if (await isAdminAuthenticated()) {
    return null;
  }
  return NextResponse.json(
    { ok: false, message: "認証が必要です。" },
    { status: 401 },
  );
}
