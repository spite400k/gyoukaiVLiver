import { FileSubmissionStore } from "./file-store";
import { PostgresSubmissionStore } from "./postgres-store";
import type { SubmissionStore } from "./types";

let cached: SubmissionStore | null = null;

function resolveDriver(): "file" | "postgres" {
  const explicit = process.env.SUBMISSION_STORE?.trim().toLowerCase();
  if (explicit === "file" || explicit === "postgres") {
    return explicit;
  }
  // 公開ホスト / DATABASE_URL があるときは Postgres（PGlite 含む）を使う。
  if (
    (process.env.DATABASE_URL?.trim() ?? "") !== "" ||
    (process.env.CURSOR_APP_ID?.trim() ?? "") !== ""
  ) {
    return "postgres";
  }
  return "file";
}

/**
 * ストレージ実装を返す。
 * ローカル既定は JSONL（file）。本番 / DATABASE_URL 時は Postgres。
 */
export function getSubmissionStore(): SubmissionStore {
  if (cached) {
    return cached;
  }
  const driver = resolveDriver();
  if (driver === "file") {
    cached = new FileSubmissionStore();
    return cached;
  }
  if (driver === "postgres") {
    cached = new PostgresSubmissionStore();
    return cached;
  }
  throw new Error(`未対応の SUBMISSION_STORE: ${String(driver)}`);
}

/** テスト用にキャッシュをリセット */
export function resetSubmissionStoreCache(): void {
  cached = null;
}

export type { SubmissionStore } from "./types";
export { FileSubmissionStore } from "./file-store";
export { MemorySubmissionStore } from "./memory-store";
export { PostgresSubmissionStore } from "./postgres-store";
