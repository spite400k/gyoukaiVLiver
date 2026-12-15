/**
 * レート制限用のクライアント識別キーを返す。
 *
 * `X-Forwarded-For` は呼び出し側が先頭に偽の IP を付けられる。
 * ホスティング層が末尾に実クライアントを付ける前提で、末尾の値だけを使う。
 * 完全な改ざん耐性は信頼できるプロキシ設定に依存する。
 */
export function clientIpKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) {
      return last;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "unknown";
}
