import fs from "node:fs";
import path from "node:path";

// Thao tác file dùng chung cho phía máy chủ.
//
// Vì sao có chú thích turbopackIgnore: khi build, Turbopack thấy lệnh đọc file thì cố đoán trước
// đó là file nào để đóng gói kèm. Ở đây đường dẫn chỉ biết lúc chạy (thư mục người dùng chọn...),
// nên bảo nó bỏ qua. Gom vào file này để những chỗ khác không phải ghi lại.

export function joinPath(...parts: string[]): string {
  return path.join(/* turbopackIgnore: true */ ...parts);
}

export async function exists(filePath: string): Promise<boolean> {
  try {
    await fs.promises.stat(/* turbopackIgnore: true */ filePath);
    return true;
  } catch {
    return false;
  }
}

/** Đọc file JSON. File không có hoặc hỏng thì trả `fallback`. */
export async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const text = await fs.promises.readFile(/* turbopackIgnore: true */ filePath, "utf8");
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

/** Giống readJsonFile nhưng chạy đồng bộ, dùng cho file cấu hình nhỏ. */
export function readJsonFileSync<T>(filePath: string, fallback: T): T {
  try {
    const text = fs.readFileSync(/* turbopackIgnore: true */ filePath, "utf8");
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

/** Tên các file trong thư mục. Thư mục không có thì trả []. */
export async function listDir(dir: string): Promise<string[]> {
  try {
    return await fs.promises.readdir(/* turbopackIgnore: true */ dir);
  } catch {
    return [];
  }
}

/** Xoá file. File không có thì bỏ qua, không báo lỗi. */
export async function removeFile(filePath: string): Promise<void> {
  await fs.promises.rm(/* turbopackIgnore: true */ filePath, { force: true });
}
