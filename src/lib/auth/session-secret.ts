import { randomBytes } from "crypto";
import { sql } from "@/lib/db";

const SETTINGS_KEY = "admin_session_secret";

const cache = globalThis as unknown as {
  adminSessionSecret?: string | null;
  adminSessionSecretPromise?: Promise<string | null>;
};

function syncFallbackSecret(): string | null {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit) {
    return explicit;
  }
  // ローカル開発向けフォールバック。本番では DB 生成または明示シークレットを使う。
  const password = process.env.ADMIN_PASSWORD?.trim();
  return password ? `derived:${password}` : null;
}

function shouldUseDbSecret(): boolean {
  return (
    (process.env.DATABASE_URL?.trim() ?? "") !== "" ||
    (process.env.CURSOR_APP_ID?.trim() ?? "") !== "" ||
    process.env.SUBMISSION_STORE?.trim().toLowerCase() === "postgres"
  );
}

/**
 * セッション署名鍵を返す。
 * 公開ホストではユーザーにセッション秘密を求めず、Postgres に生成・永続化する。
 */
export async function resolveSessionSecret(): Promise<string | null> {
  if (cache.adminSessionSecret !== undefined) {
    return cache.adminSessionSecret;
  }
  if (!cache.adminSessionSecretPromise) {
    cache.adminSessionSecretPromise = loadSessionSecret().catch((error) => {
      cache.adminSessionSecretPromise = undefined;
      throw error;
    });
  }
  return cache.adminSessionSecretPromise;
}

async function loadSessionSecret(): Promise<string | null> {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit) {
    cache.adminSessionSecret = explicit;
    return explicit;
  }

  if (!shouldUseDbSecret()) {
    const fallback = syncFallbackSecret();
    cache.adminSessionSecret = fallback;
    return fallback;
  }

  const existing = await sql<{ value: string }>(
    `select value from app_settings where key = $1`,
    [SETTINGS_KEY],
  );
  if (existing[0]?.value) {
    cache.adminSessionSecret = existing[0].value;
    return existing[0].value;
  }

  const generated = randomBytes(32).toString("hex");
  await sql(
    `insert into app_settings (key, value) values ($1, $2)
     on conflict (key) do nothing`,
    [SETTINGS_KEY, generated],
  );
  const again = await sql<{ value: string }>(
    `select value from app_settings where key = $1`,
    [SETTINGS_KEY],
  );
  const value = again[0]?.value ?? generated;
  cache.adminSessionSecret = value;
  return value;
}

/** テスト用 */
export function resetSessionSecretCache(): void {
  cache.adminSessionSecret = undefined;
  cache.adminSessionSecretPromise = undefined;
}
