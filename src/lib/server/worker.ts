import { type ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import readline from "node:readline";
import type { Job, JobCommand, JobStatus } from "@/lib/types";
import { UserError } from "./errors";
import { joinPath } from "./files";
import { keepAlive } from "./keep-alive";
import { DATA, LOG, ROOT } from "./paths";

// Nói chuyện với phần Python (worker/main.py), nơi chạy model đọc giọng.
//
// Cách làm:
// - Bật Python một lần ở việc đầu tiên rồi để nó chạy mãi (nạp model mất thời gian, không nạp lại).
// - Gửi việc: ghi một dòng JSON vào stdin của Python, vd. {"id": "...", "cmd": "speak", "text": "..."}.
// - Nhận kết quả: Python in ra stdout mỗi dòng một JSON, vd. {"id": "...", "type": "progress", "progress": 0.5}.
// - Python làm lần lượt từng việc, nên việc gửi sau tự xếp hàng chờ việc trước.
// - Trình duyệt hỏi tiến độ bằng mã việc (getJob), không chờ trực tiếp.

/** Việc đã xong được giữ lại 10 phút để trình duyệt kịp hỏi kết quả, rồi bỏ đi. */
const KEEP_FINISHED_JOB_MS = 10 * 60_000;

/** Một dòng Python gửi về. progress, model: đang chạy. done, error, cancelled: đã kết thúc. */
interface WorkerMessage extends Partial<Job> {
  id: string;
  type: "progress" | "model" | JobStatus;
}

interface WorkerState {
  /** Tiến trình Python, null khi chưa bật hoặc đã dừng. */
  python: ChildProcessWithoutNullStreams | null;
  /** Các việc đang chạy và vừa xong, theo mã việc. */
  jobs: Map<string, Job>;
}

// keepAlive: giữ lại khi `npm run dev` nạp lại code, để không bật thêm một Python nữa.
const state = keepAlive<WorkerState>("worker", () => ({ python: null, jobs: new Map() }));

/** Gửi một việc cho Python. Trả về mã việc để hỏi tiến độ bằng getJob. */
export function runJob(cmd: JobCommand, params: Record<string, unknown>): string {
  if (!state.python) startPython();

  const job: Job = { id: randomUUID(), cmd, status: "running" };
  state.jobs.set(job.id, job);
  sendToPython({ ...params, id: job.id, cmd });
  return job.id;
}

/** Tình trạng một việc. undefined nếu không có (sai mã, hoặc web vừa khởi động lại). */
export function getJob(id: string): Job | undefined {
  return state.jobs.get(id);
}

/** Bảo Python dừng một việc. Python dừng xong sẽ gửi về "cancelled". */
export function cancelJob(id: string): void {
  sendToPython({ id, cmd: "cancel" });
}

function sendToPython(message: Record<string, unknown>): void {
  state.python?.stdin.write(JSON.stringify(message) + "\n");
}

function startPython(): void {
  const pythonExe = findPython();
  if (!fs.existsSync(pythonExe)) {
    throw new UserError("Chưa cài phần Python. Hãy chạy: npm run setup", 500);
  }

  fs.mkdirSync(DATA, { recursive: true });
  const logFile = fs.openSync(LOG, "w"); // lỗi của Python (stderr) ghi vào data/nhat-ky.txt

  // CLONE_FAKE_MODEL=1: dùng model giả trong tests/fake, để thử giao diện mà không cần model thật.
  const env = process.env.CLONE_FAKE_MODEL
    ? { ...process.env, PYTHONPATH: joinPath(ROOT, "tests", "fake") }
    : process.env;

  // -X utf8: đọc ghi tiếng Việt đúng; -u: in ra ngay, không giữ lại trong bộ đệm.
  const python = spawn(pythonExe, ["-X", "utf8", "-u", joinPath(ROOT, "worker", "main.py"), DATA], {
    stdio: ["pipe", "pipe", logFile],
    windowsHide: true,
    env,
  }) as unknown as ChildProcessWithoutNullStreams;
  fs.closeSync(logFile);

  // Mỗi dòng Python in ra là tin về một việc.
  readline.createInterface({ input: python.stdout }).on("line", (line) => {
    handleMessage(JSON.parse(line) as WorkerMessage);
  });

  const onPythonStopped = () => {
    if (state.python !== python) return; // là tiến trình cũ, đã có tiến trình mới thay
    state.python = null;
    failRunningJobs();
  };
  python.on("exit", onPythonStopped);
  python.on("error", onPythonStopped);
  python.stdin.on("error", () => {}); // Python đã dừng mà vẫn ghi vào thì bỏ qua

  state.python = python;
}

function handleMessage(message: WorkerMessage): void {
  const { id, type, ...data } = message;
  const job = state.jobs.get(id);
  if (!job) return;

  if (type === "progress" || type === "model") {
    Object.assign(job, data); // cập nhật tiến độ
  } else {
    finishJob(job, type, data);
  }
}

/** Python dừng bất ngờ: báo lỗi cho mọi việc còn đang chạy. Việc sau sẽ bật lại Python. */
function failRunningJobs(): void {
  for (const job of state.jobs.values()) {
    if (job.status === "running") {
      finishJob(job, "error", { message: "Phần xử lý giọng bị dừng. Hãy thử lại, chi tiết nằm trong data/nhat-ky.txt" });
    }
  }
}

function finishJob(job: Job, status: JobStatus, data: Partial<Job>): void {
  Object.assign(job, data, { status });
  // unref: hẹn giờ này không giữ máy chủ chạy khi cần tắt.
  setTimeout(() => state.jobs.delete(job.id), KEEP_FINISHED_JOB_MS).unref();
}

/** Python trong .venv của dự án (đặt CLONE_PYTHON để dùng Python khác). */
function findPython(): string {
  if (process.env.CLONE_PYTHON) return process.env.CLONE_PYTHON;
  const exe = process.platform === "win32" ? "Scripts/python.exe" : "bin/python";
  return joinPath(ROOT, ".venv", exe);
}
