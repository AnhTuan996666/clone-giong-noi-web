import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { OutputSettings } from "@/lib/types";
import { UserError } from "./errors";
import { config, DEFAULT_OUTPUTS } from "./paths";

function freeSpace(dir: string): number | null {
  let p = dir;
  while (!fs.existsSync(p) && path.dirname(p) !== p) p = path.dirname(p);
  try {
    const s = fs.statfsSync(p);
    return s.bavail * s.bsize;
  } catch {
    return null;
  }
}

/** Cài đặt hiện tại để hiện trên trang Cài đặt. */
export function getSettings(): OutputSettings {
  const dir = config.outputDir();
  return { outputDir: dir, defaultOutputDir: DEFAULT_OUTPUTS, free: freeSpace(dir) };
}

/** Kiểm tra rồi lưu thư mục audio mới. Thư mục chưa có thì tạo. Trả về cài đặt mới. */
export function setOutputDir(input: unknown): OutputSettings {
  const raw = typeof input === "string" ? input.trim().replace(/^"(.*)"$/, "$1") : "";
  if (!raw) throw new UserError("Chưa nhập thư mục.");
  if (!path.isAbsolute(raw)) throw new UserError("Hãy nhập đường dẫn đầy đủ, ví dụ D:\\Audio\\Giong noi");
  const dir = path.resolve(raw);
  if (!fs.existsSync(path.parse(dir).root)) throw new UserError(`Không thấy ổ ${path.parse(dir).root} trên máy này.`);
  if (fs.existsSync(dir) && !fs.statSync(dir).isDirectory()) throw new UserError("Đường dẫn này là một file, không phải thư mục.");
  try {
    fs.mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, `.thu-ghi-${process.pid}`);
    fs.writeFileSync(probe, "");
    fs.rmSync(probe);
  } catch {
    throw new UserError("Không ghi được vào thư mục này. Hãy chọn thư mục khác (có quyền ghi).");
  }
  config.saveOutputDir(dir);
  return getSettings();
}

let picking: Promise<string | null> | null = null; // mỗi lúc chỉ một hộp thoại chọn thư mục

// Hộp thoại chọn thư mục của hệ điều hành. Đường dẫn bắt đầu truyền qua biến môi trường, không ghép vào lệnh.
const PICKERS: Partial<Record<NodeJS.Platform, [string, string[]]>> = {
  win32: ["powershell.exe", ["-NoProfile", "-STA", "-Command", `
    Add-Type -AssemblyName System.Windows.Forms
    [Console]::OutputEncoding = [Text.Encoding]::UTF8
    $owner = New-Object System.Windows.Forms.Form -Property @{ TopMost = $true; ShowInTaskbar = $false }
    $d = New-Object System.Windows.Forms.FolderBrowserDialog
    $d.Description = 'Chọn thư mục lưu audio'
    $d.ShowNewFolderButton = $true
    if ($env:CLONE_PICK_START -and (Test-Path -LiteralPath $env:CLONE_PICK_START)) { $d.SelectedPath = $env:CLONE_PICK_START }
    if ($d.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK) { [Console]::Out.Write($d.SelectedPath) }`]],
  darwin: ["osascript", ["-e", 'POSIX path of (choose folder with prompt "Chọn thư mục lưu audio")']],
  linux: ["zenity", ["--file-selection", "--directory", "--title=Chọn thư mục lưu audio"]],
};

/** Mở hộp thoại chọn thư mục trên máy này. Trả về đường dẫn, hoặc null nếu bấm Huỷ. */
export function pickFolder(): Promise<string | null> {
  if (picking) return picking;
  const picker = PICKERS[process.platform];
  if (!picker) return Promise.reject(new UserError("Máy này không mở được hộp thoại chọn thư mục. Hãy gõ đường dẫn."));
  const run = new Promise<string | null>((resolve, reject) => {
    const [cmd, args] = picker;
    const proc = spawn(/* turbopackIgnore: true */ cmd, args, { env: { ...process.env, CLONE_PICK_START: config.outputDir() }, windowsHide: true });
    let out = "";
    proc.stdout.setEncoding("utf8").on("data", (d: string) => { out += d; });
    proc.on("error", () => reject(new UserError("Không mở được hộp thoại chọn thư mục. Hãy gõ đường dẫn.")));
    proc.on("close", () => resolve(out.trim() || null));
  }).finally(() => { picking = null; });
  picking = run;
  return run;
}

/** Mở thư mục audio trong trình quản lý file (Explorer, Finder…). */
export function openFolder(): void {
  const dir = config.outputDir();
  fs.mkdirSync(dir, { recursive: true });
  const cmd = ({ win32: "explorer.exe", darwin: "open" } as Partial<Record<NodeJS.Platform, string>>)[process.platform] ?? "xdg-open";
  spawn(/* turbopackIgnore: true */ cmd, [dir], { detached: true, stdio: "ignore" }).on("error", () => {}).unref();
}
