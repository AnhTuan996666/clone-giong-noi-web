// Nơi lưu dữ liệu, ghi trong cau-hinh.json ở gốc dự án (riêng từng máy, không đẩy lên git).
//
//   dataDir    giọng, model (~600 MB), bản nghe thử. Mặc định <dự án>/data, đổi bằng: npm run data
//   outputDir  các bản đọc MP3. Mặc định <data>/outputs, đổi trong trang Cài đặt của web
//
// Dùng chung cho máy chủ web (lib/server) và các script (scripts/*.mjs), nên chỉ dùng thư viện có sẵn của Node.
import fs from "node:fs";
import path from "node:path";

export const CONFIG_NAME = "cau-hinh.json";
const MAX_PAST = 10; // nhớ bao nhiêu thư mục audio cũ để bài cũ vẫn phát được

export const defaultDataDir = (root) => path.join(root, "data");

export function readConfig(root) {
  try {
    return JSON.parse(fs.readFileSync(path.join(/* turbopackIgnore: true */ root, CONFIG_NAME), "utf8"));
  } catch {
    return {};
  }
}

function writeConfig(root, config) {
  const file = path.join(/* turbopackIgnore: true */ root, CONFIG_NAME);
  const clean = Object.fromEntries(Object.entries(config).filter(([, v]) => v != null && !(Array.isArray(v) && !v.length)));
  if (Object.keys(clean).length) fs.writeFileSync(file, JSON.stringify(clean, null, 2) + "\n");
  else fs.rmSync(file, { force: true });
}

export function dataDir(root) {
  const dir = process.env.CLONE_DATA_DIR || readConfig(root).dataDir;
  return dir ? path.resolve(root, dir) : defaultDataDir(root);
}

/** Lưu vị trí data mới. Chọn lại thư mục mặc định thì bỏ dòng cấu hình. */
export function saveDataDir(root, dir) {
  const config = readConfig(root);
  config.dataDir = path.resolve(dir) === defaultDataDir(root) ? undefined : path.resolve(dir);
  writeConfig(root, config);
}

export const defaultOutputDir = (root) => path.join(dataDir(root), "outputs");

export function outputDir(root) {
  const dir = readConfig(root).outputDir;
  return dir ? path.resolve(/* turbopackIgnore: true */ dir) : defaultOutputDir(root);
}

/** Thư mục audio đang dùng, rồi các thư mục đã dùng trước đó, rồi thư mục mặc định. */
export function outputDirs(root) {
  const past = readConfig(root).pastOutputDirs ?? [];
  return [...new Set([outputDir(root), ...past, defaultOutputDir(root)].map((d) => path.resolve(d)))];
}

/** Đổi thư mục lưu audio. Thư mục cũ được nhớ lại để các bài đã tạo vẫn phát và tải được. */
export function saveOutputDir(root, dir) {
  const config = readConfig(root);
  const old = outputDir(root);
  const next = path.resolve(dir);
  const past = [old, ...(config.pastOutputDirs ?? [])].filter((d) => path.resolve(d) !== next);
  config.outputDir = next === defaultOutputDir(root) ? undefined : next;
  config.pastOutputDirs = [...new Set(past)].slice(0, MAX_PAST);
  writeConfig(root, config);
}
