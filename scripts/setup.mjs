// Cài mọi thứ bằng một lệnh: npm run setup
//   0. Chọn nơi lưu dữ liệu (chỉ hỏi ở lần cài đầu; đổi sau bằng npm run data)
//   1. Gói Node.js (npm install)
//   2. Python 3.10–3.13 bản 64-bit (tự cài trên Windows và macOS nếu chưa có)
//   3. Môi trường .venv và thư viện Python
//   4. Model VieNeu-TTS (tải sẵn vào data/model)
//   5. Chép giọng mặc định trong defaults/ vào data/
//   6. Build giao diện
// Chạy lại bao nhiêu lần cũng được: bước nào xong rồi sẽ được bỏ qua hoặc làm nhanh.
// Bỏ bước tải model: npm run setup -- --bo-model
// Chọn sẵn chỗ lưu, không hỏi: npm run setup -- --data D:
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dataDir, readConfig } from "../lib/data-dir.mjs";
import { askDataDir, normalize, setDataDir } from "./data.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let DATA = dataDir(ROOT);
const VENV = path.join(ROOT, ".venv");
const win = process.platform === "win32";
const mac = process.platform === "darwin";
const args = process.argv.slice(2);
const skipModel = args.includes("--bo-model");
const dataArg = args.includes("--data") ? args.slice(args.indexOf("--data") + 1).filter((a) => !a.startsWith("--")).join(" ") : "";
const VERSIONS = ["3.12", "3.13", "3.11", "3.10"];
const CHECK = "import sys; sys.exit(0 if (3,10) <= sys.version_info[:2] < (3,14) and sys.maxsize > 2**32 else 1)";

let step = 0;
const title = (t) => console.log(`\n[${++step}/6] ${t}`);
const die = (msg) => {
  console.error(`\nLỗi: ${msg}`);
  process.exit(1);
};
// Lệnh như npm, winget trên Windows là file .cmd nên phải chạy qua shell; các tham số ở đây không có dấu cách.
const run = (cmd, args, opts = {}) => {
  const shell = win && !path.isAbsolute(cmd);
  const r = shell
    ? spawnSync([cmd, ...args].join(" "), { stdio: "inherit", cwd: ROOT, shell: true, ...opts })
    : spawnSync(cmd, args, { stdio: "inherit", cwd: ROOT, ...opts });
  return r.status === 0;
};
const quiet = (cmd, args) => {
  try {
    return spawnSync(cmd, args, { stdio: "ignore", shell: false, timeout: 60000 }).status === 0;
  } catch {
    return false;
  }
};

// ---------- 0. Nơi lưu dữ liệu ----------
const firstTime = !readConfig(ROOT).dataDir && !fs.existsSync(DATA);
if (dataArg || (firstTime && process.stdin.isTTY)) {
  console.log("\n[0/6] Chọn nơi lưu dữ liệu");
  try {
    const target = dataArg ? normalize(dataArg)
      : await askDataDir({ intro: "Lần cài đầu: chọn ổ đĩa để lưu giọng, bản đọc và model. Đổi sau được bằng: npm run data" });
    if (target) DATA = await setDataDir(target);
  } catch (e) {
    die(e.message);
  }
}
console.log(`Dữ liệu lưu ở: ${DATA}`);

// ---------- 1. Node.js ----------
title("Cài gói Node.js");
const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 20 || (major === 20 && minor < 9)) die(`Cần Node.js 20.9 trở lên, máy đang có ${process.version}. Tải bản LTS tại https://nodejs.org`);
// Máy mới: npm ci đúng phiên bản trong package-lock. Đã có node_modules thì npm install,
// vì npm ci xoá cả thư mục và hỏng nếu web đang chạy.
const fresh = !fs.existsSync(path.join(ROOT, "node_modules")) && fs.existsSync(path.join(ROOT, "package-lock.json"));
if (!run("npm", [fresh ? "ci" : "install", "--no-audit", "--no-fund"])) die("Cài gói Node.js bị lỗi, xem thông báo phía trên.");

// ---------- 2. Python ----------
title("Tìm Python 3.10–3.13 (64-bit)");
const pythonCandidates = () => {
  const list = [];
  if (win) {
    for (const v of VERSIONS) list.push(["py", `-${v}`]);
    // Chỗ cài mặc định của python.org, winget và trình cài Python mới.
    const local = process.env.LOCALAPPDATA ?? path.join(os.homedir(), "AppData", "Local");
    for (const v of VERSIONS) {
      const n = v.replace(".", "");
      list.push([path.join(local, "Programs", "Python", `Python${n}`, "python.exe")]);
      list.push([path.join(local, "Python", `pythoncore-${v}-64`, "python.exe")]);
      list.push([path.join(process.env.ProgramFiles ?? "C:\\Program Files", `Python${n}`, "python.exe")]);
    }
    list.push(["python"]);
  } else {
    for (const v of VERSIONS) list.push([`python${v}`]);
    if (mac) for (const v of VERSIONS) list.push([`/opt/homebrew/bin/python${v}`], [`/usr/local/bin/python${v}`]);
    list.push(["python3"]);
  }
  return list;
};
const findPython = () => pythonCandidates().find(([cmd, ...args]) => quiet(cmd, [...args, "-c", CHECK]));

let python = findPython();
if (!python) {
  console.log("Chưa có Python phù hợp, đang tự cài Python 3.12…");
  if (win) {
    // Trình cài Python mới (lệnh py install), nếu không có thì dùng winget.
    const ok = (quiet("py", ["install", "--help"]) && run("py", ["install", "3.12"]))
      || run("winget", ["install", "-e", "--id", "Python.Python.3.12", "--scope", "user",
        "--accept-source-agreements", "--accept-package-agreements", "--silent"]);
    if (!ok) console.log("Không tự cài được.");
  } else if (mac) {
    if (quiet("brew", ["--version"])) run("brew", ["install", "python@3.12"]);
    else console.log("Máy chưa có Homebrew (https://brew.sh) nên không tự cài được.");
  }
  python = findPython();
}
if (!python) {
  die(win || mac
    ? "Không có Python 3.10–3.13 bản 64-bit. Tải Python 3.12 tại https://www.python.org/downloads/ (khi cài nhớ chọn \"Add python.exe to PATH\") rồi chạy lại: npm run setup"
    : "Không có Python 3.10–3.13. Cài bằng trình quản lý gói, ví dụ: sudo apt install python3.12 python3.12-venv, rồi chạy lại: npm run setup");
}
console.log(`Dùng Python: ${python.join(" ")}`);

// ---------- 3. .venv và thư viện ----------
title("Tạo .venv và cài thư viện Python");
const venvPython = path.join(VENV, win ? "Scripts\\python.exe" : "bin/python");
// .venv chép từ máy khác hoặc trỏ tới Python đã gỡ thì không dùng được, tạo lại.
if (fs.existsSync(VENV) && !quiet(venvPython, ["-c", CHECK])) {
  console.log(".venv cũ không chạy được trên máy này, tạo lại.");
  fs.rmSync(VENV, { recursive: true, force: true });
}
if (!fs.existsSync(venvPython)) {
  const [cmd, ...args] = python;
  if (!run(cmd, [...args, "-m", "venv", VENV])) {
    die(win || mac ? "Không tạo được .venv." : "Không tạo được .venv. Trên Ubuntu/Debian hãy cài thêm: sudo apt install python3-venv");
  }
}
const pip = (...args) => run(venvPython, ["-m", "pip", "install", "--disable-pip-version-check", ...args]);
if (!pip("--upgrade", "pip") || !pip("-r", path.join("worker", "requirements.txt"))) {
  die("Cài thư viện Python bị lỗi, xem thông báo phía trên. Kiểm tra mạng rồi chạy lại: npm run setup");
}

// ---------- 4. Model ----------
title("Tải model giọng nói");
if (skipModel) {
  console.log("Bỏ qua (--bo-model). Model sẽ được tải khi tạo giọng lần đầu.");
} else if (!run(venvPython, [path.join("worker", "download_model.py"), DATA], { env: { ...process.env, PYTHONIOENCODING: "utf-8" } })) {
  die("Tải model bị lỗi. Kiểm tra mạng tới huggingface.co rồi chạy lại: npm run setup (phần đã tải được giữ lại).");
}

// ---------- 5. Giọng mặc định ----------
title("Chép giọng mặc định");
// defaults/voices: giọng đã clone sẵn; defaults/nghe-thu: bản nghe thử để bấm là nghe ngay.
// Chỉ chép một lần mỗi file: giọng bạn đã xoá thì chạy lại setup cũng không chép lại.
const seededFile = path.join(DATA, "mac-dinh-da-chep.json");
const seeded = new Set(fs.existsSync(seededFile) ? JSON.parse(fs.readFileSync(seededFile, "utf8")) : []);
let copied = 0;
for (const dir of ["voices", "nghe-thu"]) {
  const from = path.join(ROOT, "defaults", dir);
  if (!fs.existsSync(from)) continue;
  fs.mkdirSync(path.join(DATA, dir), { recursive: true });
  for (const f of fs.readdirSync(from)) {
    const key = `${dir}/${f}`;
    const to = path.join(DATA, dir, f);
    if (seeded.has(key)) continue;
    if (!fs.existsSync(to)) {
      fs.copyFileSync(path.join(from, f), to);
      copied++;
    }
    seeded.add(key);
  }
}
fs.writeFileSync(seededFile, JSON.stringify([...seeded], null, 2));
console.log(copied ? `Đã chép ${copied} file.` : "Đã có sẵn.");

// ---------- 6. Build ----------
title("Build giao diện");
if (!run("npm", ["run", "build"])) die("Build bị lỗi, xem thông báo phía trên.");

fs.mkdirSync(DATA, { recursive: true });
// Dấu "đã cài" để chay-web.bat mở thẳng web ở các lần sau.
fs.writeFileSync(path.join(ROOT, ".da-cai"), `ok ${new Date().toISOString()}\n`);
console.log("\nĐã cài xong. Chạy web: npm start  rồi mở http://127.0.0.1:3000");
