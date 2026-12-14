import { FileSubmissionStore } from "./file-store";
import type { SubmissionStore } from "./types";

let cached: SubmissionStore | null = null;

/**
 * ストレージ実装を返す。
 * 現状はローカル JSONL。将来は DATABASE_URL 等で Postgres 実装に差し替える。
 */
export function getSubmissionStore(): SubmissionStore {
  if (cached) {
    return cached;
  }
  const driver = process.env.SUBMISSION_STORE?.trim() || "file";
  if (driver === "file") {
    cached = new FileSubmissionStore();
    return cached;
  }
  throw new Error(
    `未対応の SUBMISSION_STORE: ${driver}. 現状は file のみ。Postgres 実装は docs/submissions.md を参照。`,
  );
}

/** テスト用にキャッシュをリセット */
export function resetSubmissionStoreCache(): void {
  cached = null;
}

export type { SubmissionStore } from "./types";
export { FileSubmissionStore } from "./file-store";
export { MemorySubmissionStore } from "./memory-store";
