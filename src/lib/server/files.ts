import fs from "node:fs";
import path from "node:path";

// Thao tác file dùng chung. Đường dẫn ở đây do người dùng hay dữ liệu quyết định lúc chạy,
// nên bảo Turbopack bỏ qua (một chỗ duy nhất) thay vì để nó dò tìm file lúc build.

export const joinPath = (...parts: string[]) => path.join(/* turbopackIgnore: true */ ...parts);

export const exists = (file: string) => fs.promises.stat(/* turbopackIgnore: true */ file).then(() => true, () => false);

/** Đọc file JSON. Không có hay hỏng thì trả fallback. */
export async function readJsonFile<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.promises.readFile(/* turbopackIgnore: true */ file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

/** Như readJsonFile nhưng đồng bộ, cho các chỗ đọc cấu hình nhỏ. */
export function readJsonFileSync<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(/* turbopackIgnore: true */ file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

export const listDir = (dir: string) => fs.promises.readdir(/* turbopackIgnore: true */ dir).catch((): string[] => []);

export const removeFile = (file: string) => fs.promises.rm(/* turbopackIgnore: true */ file, { force: true });
