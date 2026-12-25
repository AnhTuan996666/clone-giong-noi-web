import fs from "node:fs";
import { Readable } from "node:stream";

// Chỉ nhận yêu cầu từ chính trang này trên máy này, không cho website khác gọi vào.
export function guard(handler) {
  return async (req, ctx) => {
    const host = req.headers.get("host") ?? "";
    const origin = req.headers.get("origin");
    const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
    if (!local || (origin && origin !== `http://${host}`)) {
      return fail("Chỉ dùng được từ máy này.", 403);
    }
    try {
      return await handler(req, ctx);
    } catch (e) {
      if (e.userMessage) return fail(e.userMessage, e.status ?? 500);
      console.error(e);
      return fail("Có lỗi trên máy chủ. Xem cửa sổ dòng lệnh để biết chi tiết.", 500);
    }
  };
}

export const fail = (message, status = 400) => Response.json({ error: message }, { status });

export const readJson = (req) => req.json().catch(() => ({}));

/**
 * Gửi file. Có hỗ trợ Range để trình phát tua được.
 * download: tên file khi tải về (thêm Content-Disposition).
 */
export async function sendFile(req, full, { type, download, cache = "no-cache", missing = "Không tìm thấy file." }) {
  const stat = await fs.promises.stat(full).catch(() => null);
  if (!stat) return fail(missing, 404);
  const headers = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": cache };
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
  return new Response(Readable.toWeb(fs.createReadStream(full, { start, end })), { status, headers });
}
