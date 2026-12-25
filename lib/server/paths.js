import path from "node:path";

// Thư mục dữ liệu. Tên phải khớp với worker/clonegiong/config.py bên Python.
export const ROOT = process.cwd();
export const DATA = path.join(ROOT, "data");
export const VOICES = path.join(DATA, "voices");
export const OUTPUTS = path.join(DATA, "outputs");
export const TMP = path.join(DATA, "tam");
export const PREVIEWS = path.join(DATA, "nghe-thu");
export const LOG = path.join(DATA, "nhat-ky.txt");

/** Các đoạn đọc xong của một lần tạo, để phát trực tiếp. */
export const partsDir = (job) => path.join(TMP, `doan-${job}`);
