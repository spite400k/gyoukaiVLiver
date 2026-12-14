import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

type SessionPayload = {
  exp: number;
  nonce: string;
};

function getSessionSecret(): string | null {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit) {
    return explicit;
  }
  // 開発時のフォールバック。本番では ADMIN_SESSION_SECRET を必ず設定すること。
  const password = process.env.ADMIN_PASSWORD?.trim();
  return password ? `derived:${password}` : null;
}

function sign(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function encodePayload(payload: SessionPayload): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodePayload(raw: string): SessionPayload | null {
  try {
    const json = Buffer.from(raw, "base64url").toString("utf8");
    const parsed = JSON.parse(json) as SessionPayload;
    if (
      typeof parsed.exp !== "number" ||
      typeof parsed.nonce !== "string" ||
      !parsed.nonce
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createSessionToken(now = Date.now()): string | null {
  const secret = getSessionSecret();
  if (!secret) {
    return null;
  }
  const payload: SessionPayload = {
    exp: now + SESSION_TTL_MS,
    nonce: randomBytes(16).toString("hex"),
  };
  const body = encodePayload(payload);
  const signature = sign(body, secret);
  return `${body}.${signature}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  now = Date.now(),
): boolean {
  if (!token) {
    return false;
  }
  const secret = getSessionSecret();
  if (!secret) {
    return false;
  }
  const [body, signature] = token.split(".");
  if (!body || !signature) {
    return false;
  }
  const expected = sign(body, secret);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    return false;
  }
  const payload = decodePayload(body);
  if (!payload) {
    return false;
  }
  return payload.exp > now;
}

export async function setAdminSessionCookie(): Promise<boolean> {
  const token = createSessionToken();
  if (!token) {
    return false;
  }
  const jar = await cookies();
  jar.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  return true;
}

export async function clearAdminSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(ADMIN_SESSION_COOKIE);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  const token = jar.get(ADMIN_SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}
