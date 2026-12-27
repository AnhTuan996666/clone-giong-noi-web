/**
 * Client gọi API dùng chung. Mọi service PHẢI dùng hàm này, không gọi fetch() trực tiếp.
 * Lỗi luôn được ném ra dưới dạng ApiError có câu tiếng Việt đọc được.
 */

export class ApiError extends Error {
  /** Mã HTTP. Không có khi mất kết nối. */
  readonly status?: number;
  /** Việc bị người dùng dừng, không phải lỗi. */
  readonly cancelled: boolean;

  constructor(message: string, { status, cancelled = false }: { status?: number; cancelled?: boolean } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.cancelled = cancelled;
  }
}

const OFFLINE = "Không kết nối được máy chủ. Hãy kiểm tra cửa sổ dòng lệnh còn chạy không.";

interface ApiOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  /** Gửi dạng JSON. */
  json?: unknown;
  /** Gửi nguyên dữ liệu (vd. file âm thanh). */
  body?: BodyInit;
}

export async function apiFetch<T>(path: string, { method = "GET", json, body }: ApiOptions = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, json === undefined
      ? { method, body }
      : { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(json) });
  } catch {
    throw new ApiError(OFFLINE);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? "Có lỗi, hãy thử lại.", { status: res.status });
  return data as T;
}

/** Tải dữ liệu nhị phân. Trả về null nếu chưa có (404) hoặc mất kết nối. */
export async function apiFetchBinary(path: string): Promise<ArrayBuffer | null> {
  const res = await fetch(path).catch(() => null);
  return res?.ok ? res.arrayBuffer() : null;
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
