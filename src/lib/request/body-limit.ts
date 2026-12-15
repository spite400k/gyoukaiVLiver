export const MAX_SUBMISSION_BODY_BYTES = 32_768; // 32 KiB
export const MAX_ADMIN_PATCH_BODY_BYTES = 32_768;

type ReadOk<T> = { ok: true; value: T };
type ReadErr = { ok: false; status: 400 | 413; message: string };

/**
 * リクエスト本文を上限付きで読み、JSON としてパースする。
 * Content-Length がある場合は先に拒否し、無い場合は実バイト数で判定する。
 */
export async function readJsonBodyLimited<T>(
  request: Request,
  maxBytes: number,
): Promise<ReadOk<T> | ReadErr> {
  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const length = Number(contentLength);
    if (Number.isFinite(length) && length > maxBytes) {
      return {
        ok: false,
        status: 413,
        message: "リクエスト本文が大きすぎます。",
      };
    }
  }

  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > maxBytes) {
    return {
      ok: false,
      status: 413,
      message: "リクエスト本文が大きすぎます。",
    };
  }

  try {
    const text = new TextDecoder("utf-8").decode(buffer);
    return { ok: true, value: JSON.parse(text) as T };
  } catch {
    return {
      ok: false,
      status: 400,
      message: "リクエスト形式が不正です。",
    };
  }
}
