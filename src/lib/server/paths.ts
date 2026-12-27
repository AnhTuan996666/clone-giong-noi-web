import path from "node:path";

// Các thư mục dữ liệu. Tên thư mục con phải khớp với worker/clonegiong/config.py bên Python.

export const ROOT = process.cwd();
export const DATA = path.join(ROOT, "data");

/** Giọng đã clone, mỗi giọng một file <mã>.json. */
export const VOICES = path.join(DATA, "voices");
/** File tạm: file tải lên, các đoạn đang đọc dở. */
export const TMP = path.join(DATA, "tam");
/** Bản nghe thử của từng giọng. */
export const PREVIEWS = path.join(DATA, "nghe-thu");
/** Nhật ký của tiến trình Python. */
export const LOG = path.join(DATA, "nhat-ky.txt");
/** Thư mục lưu audio khi người dùng chưa chọn thư mục khác trong trang Cài đặt. */
export const DEFAULT_OUTPUTS = path.join(DATA, "outputs");
/** File cài đặt riêng của máy này (không đẩy lên git). */
export const CONFIG_FILE = path.join(ROOT, "cau-hinh.json");

/** Các đoạn đã đọc xong của một lần tạo, để trình duyệt phát ngay trong lúc đang tạo. */
export function partsDir(jobId: string): string {
  return path.join(TMP, `doan-${jobId}`);
}
