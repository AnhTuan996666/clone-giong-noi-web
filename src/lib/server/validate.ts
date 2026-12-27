import { UserError } from "./errors";

// Kiểm tra dữ liệu trình duyệt gửi lên trước khi dùng.

/** Tên bản đọc, vd. "20261226-015217-595798" (ngày-giờ-micro giây). */
export function isOutputName(text: string): boolean {
  return /^\d{8}-\d{6}-\d{6}$/.test(text);
}

/** Mã giọng hoặc mã bản nghe thử: 16 ký tự hex, vd. "04665d6f7b9a0468". */
export function isHexId(text: string): boolean {
  return /^[0-9a-f]{16}$/.test(text);
}

/** Mã công việc (UUID), vd. "1b4e28ba-2fa1-11d2-883f-0016d3cca427". */
export function isJobId(text: string): boolean {
  return /^[0-9a-f-]{36}$/.test(text);
}

/** Lấy chuỗi không rỗng. Không có thì báo lỗi `message` cho người dùng. */
export function readText(value: unknown, message: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new UserError(message);
  }
  return value;
}

export interface NumberRange {
  min: number;
  max: number;
  default: number;
}

/**
 * Lấy một số trong khoảng cho phép.
 * Không gửi hoặc không phải số thì dùng giá trị mặc định; lớn quá / nhỏ quá thì kéo về giới hạn.
 */
export function readNumber(value: unknown, range: NumberRange): number {
  if (value === null || value === undefined || value === "") return range.default;

  const number = Number(value);
  if (!Number.isFinite(number)) return range.default;

  if (number < range.min) return range.min;
  if (number > range.max) return range.max;
  return number;
}
