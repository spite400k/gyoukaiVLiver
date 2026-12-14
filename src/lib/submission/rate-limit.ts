type RateBucket = {
  timestamps: number[];
};

const buckets = new Map<string, RateBucket>();

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 5;

/**
 * プロセス内の簡易レート制限。
 * マルチインスタンス／サーバレスでは共有されないため、本番では外部ストアを使うこと。
 */
export function checkRateLimit(
  key: string,
  now = Date.now(),
  options?: { windowMs?: number; max?: number },
): { allowed: true } | { allowed: false; retryAfterMs: number } {
  const windowMs = options?.windowMs ?? WINDOW_MS;
  const max = options?.max ?? MAX_REQUESTS;
  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < windowMs);

  if (bucket.timestamps.length >= max) {
    const oldest = bucket.timestamps[0] ?? now;
    buckets.set(key, bucket);
    return { allowed: false, retryAfterMs: Math.max(0, windowMs - (now - oldest)) };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return { allowed: true };
}

/** テスト用にメモリ状態をクリア */
export function resetRateLimitState(): void {
  buckets.clear();
}
