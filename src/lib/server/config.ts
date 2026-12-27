import fs from "node:fs";
import path from "node:path";

// Cài đặt riêng của máy này, lưu trong cau-hinh.json ở gốc dự án (không đẩy lên git).
const MAX_PAST = 10;

interface StoredConfig {
  /** Thư mục lưu audio, chọn trong trang Cài đặt. Không có là dùng thư mục mặc định. */
  outputDir?: string;
  /** Các thư mục audio đã dùng trước đó, để bài cũ vẫn phát được. */
  pastOutputDirs?: string[];
}

export interface AppConfig {
  outputDir: () => string;
  /** Thư mục audio đang dùng, rồi các thư mục đã dùng trước đó, rồi thư mục mặc định. */
  outputDirs: () => string[];
  /** Đổi thư mục lưu audio, nhớ lại thư mục cũ để các bài đã tạo vẫn phát và tải được. */
  saveOutputDir: (dir: string) => void;
}

export function createConfig(root: string, defaultOutputDir: string): AppConfig {
  const file = path.join(/* turbopackIgnore: true */ root, "cau-hinh.json");

  const read = (): StoredConfig => {
    try {
      return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      return {};
    }
  };

  const write = (config: StoredConfig) => {
    const clean = Object.fromEntries(Object.entries(config).filter(([, v]) => v != null && !(Array.isArray(v) && !v.length)));
    if (Object.keys(clean).length) fs.writeFileSync(file, JSON.stringify(clean, null, 2) + "\n");
    else fs.rmSync(file, { force: true });
  };

  const outputDir = () => {
    const dir = read().outputDir;
    return dir ? path.resolve(/* turbopackIgnore: true */ dir) : defaultOutputDir;
  };

  return {
    outputDir,
    outputDirs: () => [...new Set([outputDir(), ...(read().pastOutputDirs ?? []), defaultOutputDir].map((d) => path.resolve(d)))],
    saveOutputDir(dir) {
      const config = read();
      const next = path.resolve(dir);
      const past = [outputDir(), ...(config.pastOutputDirs ?? [])].filter((d) => path.resolve(d) !== next);
      config.outputDir = next === defaultOutputDir ? undefined : next;
      config.pastOutputDirs = [...new Set(past)].slice(0, MAX_PAST);
      write(config);
    },
  };
}
