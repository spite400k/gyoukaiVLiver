import { timingSafeEqual } from "crypto";

/**
 * 定数時間での文字列比較。長さが違う場合もダミー比較して時間差を抑える。
 */
export function safeEqualString(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  const max = Math.max(left.length, right.length, 1);
  const paddedLeft = Buffer.alloc(max);
  const paddedRight = Buffer.alloc(max);
  left.copy(paddedLeft);
  right.copy(paddedRight);
  const equal = timingSafeEqual(paddedLeft, paddedRight);
  return equal && left.length === right.length;
}

export function getAdminPassword(): string | null {
  const value = process.env.ADMIN_PASSWORD?.trim();
  return value ? value : null;
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = getAdminPassword();
  if (!expected) {
    return false;
  }
  return safeEqualString(candidate, expected);
}
