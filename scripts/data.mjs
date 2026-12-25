// Chọn hoặc đổi chỗ lưu thư mục data (giọng, kết quả, model ~600 MB), ví dụ sang ổ D cho đỡ nặng ổ C.
//
//   npm run data                 hỏi và cho chọn
//   npm run data -- D:           chuyển sang D:\CloneGiong\data
//   npm run data -- "E:\Du lieu" chuyển sang đúng thư mục này
//   npm run data -- mac-dinh     về lại <dự án>/data
//
// Dữ liệu cũ được chuyển sang chỗ mới (chép xong, kiểm tra đủ rồi mới xoá chỗ cũ).
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dataDir, defaultDataDir, saveDataDir } from "../lib/data-dir.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const win = process.platform === "win32";
const FOLDER = path.join("CloneGiong", "data"); // tên thư mục khi chỉ chọn ổ đĩa

const gb = (bytes) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.round(bytes / 1e6)} MB`);

function size(dir) {
  let total = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) total += size(p);
    else if (e.isFile()) total += fs.statSync(p).size;
  }
  return total;
}

/** Dung lượng còn trống ở ổ chứa thư mục (thư mục chưa có thì xem thư mục cha gần nhất). */
function free(dir) {
  let p = path.resolve(dir);
  while (!fs.existsSync(p) && path.dirname(p) !== p) p = path.dirname(p);
  try {
    const s = fs.statfsSync(p);
    return s.bavail * s.bsize;
  } catch {
    return null;
  }
}

const isEmpty = (dir) => !fs.existsSync(dir) || fs.readdirSync(dir).length === 0;

function drives() {
  if (!win) return [];
  return "CDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((d) => `${d}:\\`).filter((d) => fs.existsSync(d));
}

/** "D", "D:", "D:\" → D:\CloneGiong\data; "mac-dinh" → <dự án>/data; còn lại giữ nguyên đường dẫn. */
export function normalize(input) {
  const s = input.trim().replace(/^"(.*)"$/, "$1");
  if (/^(mac-dinh|mặc định|default)$/i.test(s)) return defaultDataDir(ROOT);
  if (win && /^[a-z]:?\\?$/i.test(s)) return path.join(`${s[0].toUpperCase()}:\\`, FOLDER);
  return path.resolve(ROOT, s);
}

async function webRunning() {
  try {
    await fetch("http://127.0.0.1:3000/api/presets", { signal: AbortSignal.timeout(1000) });
    return true;
  } catch {
    return false;
  }
}

/** Chuyển dữ liệu từ `from` sang `to`. Cùng ổ thì đổi tên, khác ổ thì chép rồi xoá. */
function move(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (fs.existsSync(to)) fs.rmdirSync(to); // thư mục trống
  try {
    fs.renameSync(from, to);
    return;
  } catch (e) {
    if (!["EXDEV", "EPERM", "EACCES"].includes(e.code)) throw e;
  }
  console.log("Khác ổ đĩa, đang chép (model khá nặng nên có thể mất vài phút)…");
  const want = size(from);
  fs.cpSync(from, to, { recursive: true, errorOnExist: true, force: false });
  const got = size(to);
  if (got !== want) throw new Error(`Chép thiếu: được ${gb(got)} trên ${gb(want)}. Dữ liệu cũ vẫn còn nguyên ở ${from}`);
  fs.rmSync(from, { recursive: true, force: true });
}

/**
 * Đặt thư mục data về `target`, chuyển dữ liệu cũ sang nếu có. Trả về thư mục đang dùng.
 * Ném lỗi có câu dễ hiểu nếu không làm được; khi đó không có gì bị thay đổi.
 */
export async function setDataDir(target) {
  const from = dataDir(ROOT);
  const to = path.resolve(target);
  if (to === from) {
    console.log(`Vẫn dùng: ${to}`);
    return to;
  }
  const drive = path.parse(to).root;
  if (!fs.existsSync(drive)) throw new Error(`Không thấy ổ ${drive} trên máy này.`);
  const rel = path.relative(from, to);
  if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) throw new Error("Không chọn thư mục nằm bên trong thư mục data hiện tại.");
  if (!isEmpty(to)) throw new Error(`${to} đã có file. Hãy chọn một thư mục trống hoặc chưa có.`);

  if (!isEmpty(from)) {
    if (await webRunning()) throw new Error("Web đang chạy. Hãy tắt web (đóng cửa sổ npm start / chay-web.bat) rồi chạy lại lệnh này.");
    const need = size(from), room = free(to);
    if (room != null && room < need * 1.05) throw new Error(`Ổ đích chỉ còn ${gb(room)}, cần khoảng ${gb(need)}.`);
    console.log(`Chuyển ${gb(need)} từ ${from} sang ${to}…`);
    move(from, to);
  } else {
    fs.mkdirSync(to, { recursive: true });
  }
  saveDataDir(ROOT, to);
  console.log(`Xong. Dữ liệu giờ lưu ở: ${to}`);
  return to;
}

/** Hỏi người dùng muốn lưu ở đâu. Trả về đường dẫn, hoặc null nếu giữ nguyên. */
export async function askDataDir({ intro } = {}) {
  const current = dataDir(ROOT);
  const options = [...new Set([defaultDataDir(ROOT), ...drives().map((d) => path.join(d, FOLDER))])];
  if (intro) console.log(intro);
  console.log(`Thư mục data hiện tại: ${current}${fs.existsSync(current) ? ` (${gb(size(current))})` : ""}`);
  console.log("Chọn nơi lưu (model khoảng 600 MB, mỗi bài đọc thêm vài MB):");
  options.forEach((o, i) => {
    const room = free(o);
    const tags = [o === defaultDataDir(ROOT) && "trong thư mục dự án", o === current && "đang dùng", room != null && `ổ còn trống ${gb(room)}`];
    console.log(`  ${i + 1}) ${o}  (${tags.filter(Boolean).join(", ")})`);
  });
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question("Gõ số, hoặc gõ đường dẫn khác. Enter = giữ nguyên: ")).trim();
  rl.close();
  if (!answer) return null;
  const n = Number(answer);
  return Number.isInteger(n) && n >= 1 && n <= options.length ? options[n - 1] : normalize(answer);
}

// Chạy trực tiếp: npm run data [-- <chỗ mới>]
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const arg = process.argv.slice(2).join(" ");
    const target = arg ? normalize(arg) : process.stdin.isTTY ? await askDataDir() : null;
    if (target) await setDataDir(target);
    else console.log(`Giữ nguyên: ${dataDir(ROOT)}`);
  } catch (e) {
    console.error(`\nLỗi: ${e.message}`);
    process.exit(1);
  }
}
