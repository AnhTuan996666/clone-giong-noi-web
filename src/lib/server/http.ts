import fs from "node:fs";
import { Readable } from "node:stream";
import { UserError } from "./errors";

/** Kết quả của một route: Response gửi nguyên, dữ liệu khác gửi dạng JSON, không trả gì thì { ok: true }. */
type Result = Response | object | void;

type Handler<P> = (req: Request, params: P) => Promise<Result> | Result;

/** Dạng hàm Next.js gọi. */
type NextHandler<P> = (req: Request, ctx: { params: Promise<P> }) => Promise<Response>;

const LOCAL_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;

/**
 * Bọc một route API:
 * - chỉ nhận yêu cầu từ chính trang này trên máy này, không cho website khác gọi vào;
 * - đổi UserError thành câu báo lỗi, lỗi khác thành câu chung (chi tiết in ra cửa sổ dòng lệnh);
 * - đổi kết quả thành JSON.
 */
export function route<P = Record<string, never>>(handler: Handler<P>): NextHandler<P> {
  return async (req, ctx) => {
    const host = req.headers.get("host") ?? "";
    const origin = req.headers.get("origin");
    if (!LOCAL_HOST.test(host) || (origin && origin !== `http://${host}`)) return fail("Chỉ dùng được từ máy này.", 403);
    try {
      const result = await handler(req, await ctx.params);
      return result instanceof Response ? result : Response.json(result ?? { ok: true });
    } catch (e) {
      if (e instanceof UserError) return fail(e.message, e.status);
      console.error(e);
      return fail("Có lỗi trên máy chủ. Xem cửa sổ dòng lệnh để biết chi tiết.", 500);
    }
  };
}

export const fail = (message: string, status = 400) => Response.json({ error: message }, { status });

/** Đọc thân yêu cầu JSON. Hỏng hay không phải đối tượng thì trả {}. */
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const data: unknown = await req.json().catch(() => ({}));
  return typeof data === "object" && data != null && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
}

interface SendFileOptions {
  type: string;
  /** Tên file khi tải về (thêm Content-Disposition). */
  download?: string;
  cache?: string;
  missing?: string;
}

/** Gửi file. Có hỗ trợ Range để trình phát tua được. */
export async function sendFile(req: Request, full: string, { type, download, cache = "no-cache", missing = "Không tìm thấy file." }: SendFileOptions) {
  const stat = await fs.promises.stat(/* turbopackIgnore: true */ full).catch(() => null);
  if (!stat) return fail(missing, 404);
  const headers: Record<string, string> = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": cache };
  if (download) headers["Content-Disposition"] = `attachment; filename="${download}"`;

  let start = 0, end = stat.size - 1, status = 200;
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (m) {
    start = Number(m[1]);
    if (m[2]) end = Math.min(end, Number(m[2]));
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${stat.size}` } });
    status = 206;
    headers["Content-Range"] = `bytes ${start}-${end}/${stat.size}`;
  }
  headers["Content-Length"] = String(end - start + 1);
  const body = Readable.toWeb(fs.createReadStream(/* turbopackIgnore: true */ full, { start, end })) as unknown as ReadableStream;
  return new Response(body, { status, headers });
}
