import fs from "node:fs";
import { Readable } from "node:stream";
import { UserError } from "./errors";

// Các hàm dùng chung cho mọi file route.ts trong src/app/api.

/** Hàm xử lý của một route: nhận yêu cầu và tham số trên đường dẫn (vd. { id }), trả về Response. */
type RouteHandler<Params> = (req: Request, params: Params) => Promise<Response>;

/** Dạng hàm mà Next.js gọi khi có yêu cầu tới route. */
type NextRouteHandler<Params> = (req: Request, context: { params: Promise<Params> }) => Promise<Response>;

/**
 * Bọc hàm xử lý của một route. Dùng: export const GET = apiRoute(async (req, params) => { ... }).
 *
 * Việc làm thêm cho mọi route:
 * 1. Chặn yêu cầu không đến từ chính trang này trên máy này (website khác không gọi vào được).
 * 2. Lấy tham số trên đường dẫn ra sẵn (Next.js để trong một Promise).
 * 3. Bắt lỗi: UserError thì trả câu báo của nó, lỗi khác trả câu chung và in chi tiết ra cửa sổ dòng lệnh.
 */
export function apiRoute<Params = object>(handler: RouteHandler<Params>): NextRouteHandler<Params> {
  return async (req, context) => {
    if (!isFromThisMachine(req)) {
      return errorResponse("Chỉ dùng được từ máy này.", 403);
    }

    try {
      const params = await context.params;
      return await handler(req, params);
    } catch (error) {
      if (error instanceof UserError) {
        return errorResponse(error.message, error.status);
      }
      console.error(error);
      return errorResponse("Có lỗi trên máy chủ. Xem cửa sổ dòng lệnh để biết chi tiết.", 500);
    }
  };
}

/** Yêu cầu phải gửi tới localhost, và nếu trình duyệt ghi trang gửi (Origin) thì phải là chính trang này. */
function isFromThisMachine(req: Request): boolean {
  const host = req.headers.get("host") ?? "";
  const origin = req.headers.get("origin");

  const isLocalHost = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  if (!isLocalHost) return false;

  if (origin && origin !== `http://${host}`) return false;
  return true;
}

/** Trả lỗi dạng { error: "câu báo" }, trình duyệt hiện câu này cho người dùng. */
export function errorResponse(message: string, status = 400): Response {
  return Response.json({ error: message }, { status });
}

/** Trả { ok: true } cho các route chỉ làm việc mà không có gì để gửi về. */
export function okResponse(): Response {
  return Response.json({ ok: true });
}

/** Đọc thân yêu cầu dạng JSON. Thân hỏng hoặc không phải đối tượng thì trả {}. */
export async function readJsonBody(req: Request): Promise<Record<string, unknown>> {
  let data: unknown;
  try {
    data = await req.json();
  } catch {
    return {};
  }

  const isObject = typeof data === "object" && data !== null && !Array.isArray(data);
  return isObject ? (data as Record<string, unknown>) : {};
}

interface SendFileOptions {
  /** Loại file, vd. "audio/mpeg". */
  type: string;
  /** Có giá trị thì trình duyệt tải file về với tên này, thay vì phát. */
  downloadName?: string;
  /** Header Cache-Control. */
  cache?: string;
  /** Câu báo khi không có file. */
  missingMessage?: string;
}

/**
 * Gửi một file về trình duyệt.
 * Hỗ trợ header Range (trình duyệt xin "từ byte X đến byte Y") để trình phát tua được.
 */
export async function sendFile(req: Request, filePath: string, options: SendFileOptions): Promise<Response> {
  const { type, downloadName, cache = "no-cache", missingMessage = "Không tìm thấy file." } = options;

  const stat = await fs.promises.stat(/* turbopackIgnore: true */ filePath).catch(() => null);
  if (!stat) return errorResponse(missingMessage, 404);
  const fileSize = stat.size;

  const headers: Record<string, string> = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": cache,
  };
  if (downloadName) {
    headers["Content-Disposition"] = `attachment; filename="${downloadName}"`;
  }

  // Mặc định gửi cả file.
  let start = 0;
  let end = fileSize - 1;
  let status = 200;

  // Trình duyệt chỉ xin một phần, vd. "bytes=1000-" hoặc "bytes=1000-1999".
  const range = parseRange(req.headers.get("range"));
  if (range) {
    start = range.start;
    if (range.end !== null) end = Math.min(end, range.end);

    if (start > end) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${fileSize}` } });
    }
    status = 206;
    headers["Content-Range"] = `bytes ${start}-${end}/${fileSize}`;
  }
  headers["Content-Length"] = String(end - start + 1);

  const fileStream = fs.createReadStream(/* turbopackIgnore: true */ filePath, { start, end });
  const body = Readable.toWeb(fileStream) as unknown as ReadableStream;
  return new Response(body, { status, headers });
}

/** Đọc header Range "bytes=<đầu>-<cuối>". Cuối có thể bỏ trống (đến hết file). */
function parseRange(header: string | null): { start: number; end: number | null } | null {
  const match = /^bytes=(\d+)-(\d*)$/.exec(header ?? "");
  if (!match) return null;

  const [, startText, endText] = match;
  return {
    start: Number(startText),
    end: endText ? Number(endText) : null,
  };
}
