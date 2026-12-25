import path from "node:path";
import { dataDir } from "../data-dir.mjs";

// Thư mục dữ liệu, đổi chỗ được bằng npm run data. Tên các thư mục con phải khớp với worker/clonegiong/config.py.
export const ROOT = process.cwd();
export const DATA = dataDir(ROOT);
export const VOICES = path.join(DATA, "voices");
export const OUTPUTS = path.join(DATA, "outputs");
export const TMP = path.join(DATA, "tam");
export const PREVIEWS = path.join(DATA, "nghe-thu");
export const LOG = path.join(DATA, "nhat-ky.txt");

/** Các đoạn đọc xong của một lần tạo, để phát trực tiếp. */
export const partsDir = (job) => path.join(TMP, `doan-${job}`);
