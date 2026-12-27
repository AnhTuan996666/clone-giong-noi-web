import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { OutputSettings } from "@/lib/types";
import { getOutputDir, saveOutputDir } from "./config";
import { UserError } from "./errors";
import { DEFAULT_OUTPUTS } from "./paths";

// Trang Cài đặt: xem, đổi và mở thư mục lưu audio.
// Hộp thoại "Chọn thư mục…" nằm riêng trong folder-picker.ts.

/** Cài đặt hiện tại để hiện trên trang Cài đặt. */
export function getSettings(): OutputSettings {
  const outputDir = getOutputDir();
  return {
    outputDir,
    defaultOutputDir: DEFAULT_OUTPUTS,
    free: freeSpace(outputDir),
  };
}

/** Kiểm tra rồi lưu thư mục audio người dùng nhập. Thư mục chưa có thì tạo. Trả về cài đặt mới. */
export function setOutputDir(input: unknown): OutputSettings {
  // Bỏ khoảng trắng và dấu ngoặc kép (Windows "Copy as path" thêm ngoặc kép).
  const typed = typeof input === "string" ? input.trim().replace(/^"(.*)"$/, "$1") : "";

  if (!typed) {
    throw new UserError("Chưa nhập thư mục.");
  }
  if (!path.isAbsolute(typed)) {
    throw new UserError("Hãy nhập đường dẫn đầy đủ, ví dụ D:\\Audio\\Giong noi");
  }

  const dir = path.resolve(typed);
  const drive = path.parse(dir).root; // vd. "D:\"

  if (!fs.existsSync(drive)) {
    throw new UserError(`Không thấy ổ ${drive} trên máy này.`);
  }
  if (fs.existsSync(dir) && !fs.statSync(dir).isDirectory()) {
    throw new UserError("Đường dẫn này là một file, không phải thư mục.");
  }
  if (!canWriteTo(dir)) {
    throw new UserError("Không ghi được vào thư mục này. Hãy chọn thư mục khác (có quyền ghi).");
  }

  saveOutputDir(dir);
  return getSettings();
}

/** Mở thư mục audio trong trình quản lý file của máy (Explorer, Finder…). */
export function openFolder(): void {
  const dir = getOutputDir();
  fs.mkdirSync(dir, { recursive: true });

  let command = "xdg-open"; // Linux
  if (process.platform === "win32") command = "explorer.exe";
  if (process.platform === "darwin") command = "open";

  const child = spawn(/* turbopackIgnore: true */ command, [dir], { detached: true, stdio: "ignore" });
  child.on("error", () => {}); // không mở được thì thôi, không làm sập máy chủ
  child.unref(); // không chờ cửa sổ thư mục đóng
}

/** Thử tạo thư mục rồi ghi và xoá một file nhỏ trong đó. */
function canWriteTo(dir: string): boolean {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const testFile = path.join(dir, `.thu-ghi-${process.pid}`);
    fs.writeFileSync(testFile, "");
    fs.rmSync(testFile);
    return true;
  } catch {
    return false;
  }
}

/** Dung lượng còn trống (byte) của ổ chứa thư mục. Không đọc được thì trả null. */
function freeSpace(dir: string): number | null {
  // Thư mục có thể chưa được tạo: đi ngược lên tới thư mục cha đầu tiên đã có.
  let existingDir = dir;
  while (!fs.existsSync(existingDir) && path.dirname(existingDir) !== existingDir) {
    existingDir = path.dirname(existingDir);
  }

  try {
    const disk = fs.statfsSync(existingDir);
    return disk.bavail * disk.bsize; // số khối còn trống × kích thước mỗi khối
  } catch {
    return null;
  }
}
