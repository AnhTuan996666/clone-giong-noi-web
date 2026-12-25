// Thư mục chứa dữ liệu (giọng, kết quả, model ~600 MB). Mặc định là <dự án>/data,
// đổi được sang ổ khác bằng: npm run data
//
// Thứ tự ưu tiên: biến môi trường CLONE_DATA_DIR → file cau-hinh.json ở gốc dự án → <dự án>/data.
// Dùng chung cho máy chủ web (lib/server/paths.js) và các script (scripts/*.mjs), nên chỉ dùng thư viện có sẵn của Node.
import fs from "node:fs";
import path from "node:path";

export const CONFIG_NAME = "cau-hinh.json";

export const defaultDataDir = (root) => path.join(root, "data");

export function readConfig(root) {
  try {
    return JSON.parse(fs.readFileSync(path.join(/* turbopackIgnore: true */ root, CONFIG_NAME), "utf8"));
  } catch {
    return {};
  }
}

export function dataDir(root) {
  const dir = process.env.CLONE_DATA_DIR || readConfig(root).dataDir;
  return dir ? path.resolve(root, dir) : defaultDataDir(root);
}

/** Lưu vị trí mới. Chọn lại thư mục mặc định thì bỏ dòng cấu hình. */
export function saveDataDir(root, dir) {
  const file = path.join(root, CONFIG_NAME);
  const config = readConfig(root);
  if (path.resolve(dir) === defaultDataDir(root)) delete config.dataDir;
  else config.dataDir = path.resolve(dir);
  if (Object.keys(config).length) fs.writeFileSync(file, JSON.stringify(config, null, 2) + "\n");
  else fs.rmSync(file, { force: true });
}
