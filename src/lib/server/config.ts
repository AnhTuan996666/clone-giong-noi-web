import fs from "node:fs";
import path from "node:path";
import { readJsonFileSync } from "./files";
import { CONFIG_FILE, DEFAULT_OUTPUTS } from "./paths";

// Cài đặt thư mục lưu audio, ghi trong file cau-hinh.json ở gốc dự án.
//
// Ví dụ nội dung file:
// {
//   "outputDir": "D:\\Audio",                 <- thư mục đang dùng
//   "pastOutputDirs": ["C:\\Audio cu"]        <- thư mục đã dùng trước đó
// }
//
// Vì sao nhớ thư mục cũ: đổi sang thư mục mới thì các bài đã tạo vẫn nằm ở thư mục cũ,
// phải biết chỗ đó mới phát, tải và xoá được.

/** Nhớ tối đa bao nhiêu thư mục cũ. */
const MAX_PAST_DIRS = 10;

interface ConfigFile {
  outputDir?: string;
  pastOutputDirs?: string[];
}

function readConfig(): ConfigFile {
  return readJsonFileSync<ConfigFile>(CONFIG_FILE, {});
}

/** Ghi cài đặt. Không còn gì đáng lưu thì xoá luôn file, quay về mặc định. */
function writeConfig(config: ConfigFile): void {
  const toSave: ConfigFile = {};
  if (config.outputDir) toSave.outputDir = config.outputDir;
  if (config.pastOutputDirs && config.pastOutputDirs.length > 0) toSave.pastOutputDirs = config.pastOutputDirs;

  if (Object.keys(toSave).length === 0) {
    fs.rmSync(CONFIG_FILE, { force: true });
  } else {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(toSave, null, 2) + "\n");
  }
}

/** Thư mục lưu audio đang dùng. Đọc lại file mỗi lần vì người dùng đổi được bất cứ lúc nào. */
export function getOutputDir(): string {
  const dir = readConfig().outputDir;
  if (!dir) return DEFAULT_OUTPUTS;
  return path.resolve(dir);
}

/** Mọi thư mục có thể chứa bài đã tạo: đang dùng trước, rồi các thư mục cũ, cuối cùng là mặc định. */
export function getAllOutputDirs(): string[] {
  const candidates = [getOutputDir(), ...(readConfig().pastOutputDirs ?? []), DEFAULT_OUTPUTS];

  const result: string[] = [];
  for (const dir of candidates) {
    const fullPath = path.resolve(dir);
    if (!result.includes(fullPath)) result.push(fullPath);
  }
  return result;
}

/** Đổi thư mục lưu audio. Thư mục đang dùng được chuyển vào danh sách thư mục cũ. */
export function saveOutputDir(dir: string): void {
  const config = readConfig();
  const newDir = path.resolve(dir);

  // Danh sách thư mục cũ mới: thư mục đang dùng lên đầu, bỏ trùng, bỏ chính thư mục vừa chọn.
  const pastDirs: string[] = [];
  for (const oldDir of [getOutputDir(), ...(config.pastOutputDirs ?? [])]) {
    const isNewDir = path.resolve(oldDir) === newDir;
    if (!isNewDir && !pastDirs.includes(oldDir)) pastDirs.push(oldDir);
  }

  // Chọn đúng thư mục mặc định thì không cần ghi lại.
  config.outputDir = newDir === DEFAULT_OUTPUTS ? undefined : newDir;
  config.pastOutputDirs = pastDirs.slice(0, MAX_PAST_DIRS);
  writeConfig(config);
}
