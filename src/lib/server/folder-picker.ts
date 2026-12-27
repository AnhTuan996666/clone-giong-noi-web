import { spawn } from "node:child_process";
import { getOutputDir } from "./config";
import { UserError } from "./errors";

// Nút "Chọn thư mục…" ở trang Cài đặt: mở hộp thoại chọn thư mục của hệ điều hành.
//
// Trình duyệt không cho trang web biết đường dẫn thật của thư mục, nên máy chủ (chạy trên chính
// máy này) tự mở hộp thoại bằng một chương trình có sẵn của hệ điều hành, rồi đọc đường dẫn
// chương trình đó in ra.

/**
 * Lệnh PowerShell mở hộp thoại FolderBrowserDialog của Windows.
 * Thư mục mở sẵn lúc đầu truyền qua biến môi trường CLONE_PICK_START, không ghép vào lệnh,
 * để đường dẫn có ký tự lạ cũng không chạy nhầm thành lệnh.
 */
const WINDOWS_SCRIPT = `
  Add-Type -AssemblyName System.Windows.Forms
  [Console]::OutputEncoding = [Text.Encoding]::UTF8

  # Cửa sổ ẩn nằm trên cùng, để hộp thoại không bị trình duyệt che mất
  $owner = New-Object System.Windows.Forms.Form -Property @{ TopMost = $true; ShowInTaskbar = $false }

  $dialog = New-Object System.Windows.Forms.FolderBrowserDialog
  $dialog.Description = 'Chọn thư mục lưu audio'
  $dialog.ShowNewFolderButton = $true
  if ($env:CLONE_PICK_START -and (Test-Path -LiteralPath $env:CLONE_PICK_START)) {
    $dialog.SelectedPath = $env:CLONE_PICK_START
  }

  # Bấm OK thì in đường dẫn ra, bấm Huỷ thì không in gì
  if ($dialog.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK) {
    [Console]::Out.Write($dialog.SelectedPath)
  }
`;

/** Chương trình mở hộp thoại trên từng hệ điều hành. */
function pickerCommand(): { command: string; args: string[] } | null {
  switch (process.platform) {
    case "win32":
      return { command: "powershell.exe", args: ["-NoProfile", "-STA", "-Command", WINDOWS_SCRIPT] };
    case "darwin":
      return { command: "osascript", args: ["-e", 'POSIX path of (choose folder with prompt "Chọn thư mục lưu audio")'] };
    case "linux":
      return { command: "zenity", args: ["--file-selection", "--directory", "--title=Chọn thư mục lưu audio"] };
    default:
      return null;
  }
}

/** Hộp thoại đang mở (nếu có). Bấm nút nhiều lần thì dùng chung, không mở thêm hộp thoại. */
let openDialog: Promise<string | null> | null = null;

/** Mở hộp thoại chọn thư mục. Trả về đường dẫn đã chọn, hoặc null nếu người dùng bấm Huỷ. */
export function pickFolder(): Promise<string | null> {
  if (openDialog) return openDialog;

  const picker = pickerCommand();
  if (!picker) {
    return Promise.reject(new UserError("Máy này không mở được hộp thoại chọn thư mục. Hãy gõ đường dẫn."));
  }

  openDialog = runPicker(picker.command, picker.args).finally(() => {
    openDialog = null;
  });
  return openDialog;
}

/** Chạy chương trình, chờ nó đóng rồi trả về những gì nó in ra. */
function runPicker(command: string, args: string[]): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const child = spawn(/* turbopackIgnore: true */ command, args, {
      env: { ...process.env, CLONE_PICK_START: getOutputDir() },
      windowsHide: true,
    });

    let output = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      output += chunk;
    });

    child.on("error", () => {
      reject(new UserError("Không mở được hộp thoại chọn thư mục. Hãy gõ đường dẫn."));
    });
    child.on("close", () => {
      const chosenPath = output.trim();
      resolve(chosenPath || null);
    });
  });
}
