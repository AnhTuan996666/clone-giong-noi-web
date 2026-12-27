import { UserError } from "./errors";

// Kiểm tra tham số từ trình duyệt trước khi dùng. Sai thì ném UserError, route trả lỗi 400.

export const isOutputName = (s: string) => /^\d{8}-\d{6}-\d{6}$/.test(s); // 20261226-015217-595798
export const isHexId = (s: string) => /^[0-9a-f]{16}$/.test(s); // mã giọng, mã bản nghe thử
export const isJobId = (s: string) => /^[0-9a-f-]{36}$/.test(s);

/** Điều kiện sai thì báo lỗi cho người dùng. */
export function ensure(ok: unknown, message: string, status = 400): asserts ok {
  if (!ok) throw new UserError(message, status);
}

/** Chuỗi không rỗng, không thì báo lỗi. */
export function requireText(value: unknown, message: string): string {
  ensure(typeof value === "string" && value.trim() !== "", message);
  return value;
}

export interface Range {
  min: number;
  max: number;
  default: number;
}

/** Ép số về trong khoảng cho phép, không hợp lệ thì dùng mặc định. */
export function clamp(value: unknown, range: Range): number {
  const n = Number(value);
  return value != null && value !== "" && Number.isFinite(n) ? Math.min(range.max, Math.max(range.min, n)) : range.default;
}
