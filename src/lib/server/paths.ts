import path from "node:path";
import { createConfig } from "./config";

// Thư mục dữ liệu. Tên các thư mục con phải khớp với worker/clonegiong/config.py.
export const ROOT = process.cwd();
export const DATA = path.join(ROOT, "data");
export const VOICES = path.join(DATA, "voices");
export const TMP = path.join(DATA, "tam");
export const PREVIEWS = path.join(DATA, "nghe-thu");
export const LOG = path.join(DATA, "nhat-ky.txt");
export const DEFAULT_OUTPUTS = path.join(DATA, "outputs");

export const config = createConfig(ROOT, DEFAULT_OUTPUTS);

/** Thư mục lưu audio, đổi được trong trang Cài đặt nên đọc lại mỗi lần dùng. */
export const outputsDir = () => config.outputDir();
/** Mọi thư mục có thể chứa bài đã tạo: đang dùng, đã dùng trước đó, mặc định. */
export const allOutputDirs = () => config.outputDirs();

/** Các đoạn đọc xong của một lần tạo, để phát trực tiếp. */
export const partsDir = (job: string) => path.join(TMP, `doan-${job}`);
