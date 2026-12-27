import { type ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import type { Job, JobCommand, JobStatus } from "@/lib/types";
import { UserError } from "./errors";
import { DATA, LOG, ROOT } from "./paths";

// Chạy worker/main.py một lần rồi giữ nó sống, gửi việc qua stdin và nhận kết quả qua stdout (mỗi dòng một JSON).
// Python làm lần lượt từng việc nên các việc gửi sau tự xếp hàng chờ.

const JOB_TTL = 10 * 60_000; // giữ kết quả 10 phút cho trình duyệt hỏi

interface WorkerState {
  proc: ChildProcessWithoutNullStreams | null;
  jobs: Map<string, Job>;
}

/** Một dòng Python gửi về. type: progress | model (tiến độ), done | error | cancelled (kết thúc). */
interface WorkerMessage extends Partial<Job> {
  id: string;
  type: "progress" | "model" | JobStatus;
}

// Giữ trong globalThis để `next dev` nạp lại code mà không bật thêm Python.
const g = globalThis as typeof globalThis & { __cloneGiong?: WorkerState };
const state: WorkerState = (g.__cloneGiong ??= { proc: null, jobs: new Map() });

function pythonPath(): string {
  if (process.env.CLONE_PYTHON) return process.env.CLONE_PYTHON;
  const file = process.platform === "win32" ? "Scripts/python.exe" : "bin/python";
  return path.join(/*turbopackIgnore: true*/ ROOT, ".venv", file);
}

function start() {
  const python = pythonPath();
  if (!fs.existsSync(python)) throw new UserError("Chưa cài phần Python. Hãy chạy: npm run setup", 500);
  fs.mkdirSync(DATA, { recursive: true });
  const log = fs.openSync(LOG, "w");
  const proc = spawn(python, ["-X", "utf8", "-u", path.join(/*turbopackIgnore: true*/ ROOT, "worker", "main.py"), DATA], {
    stdio: ["pipe", "pipe", log],
    windowsHide: true,
    // CLONE_FAKE_MODEL=1: dùng model giả trong tests/fake để thử giao diện mà không cần model thật.
    env: process.env.CLONE_FAKE_MODEL ? { ...process.env, PYTHONPATH: path.join(/*turbopackIgnore: true*/ ROOT, "tests", "fake") } : process.env,
  }) as unknown as ChildProcessWithoutNullStreams;
  fs.closeSync(log);

  readline.createInterface({ input: proc.stdout }).on("line", (line) => {
    const { id, type, ...data } = JSON.parse(line) as WorkerMessage;
    const job = state.jobs.get(id);
    if (!job) return;
    if (type === "progress" || type === "model") Object.assign(job, data);
    else finish(job, type, data);
  });

  const died = () => {
    if (state.proc !== proc) return;
    state.proc = null;
    for (const job of state.jobs.values()) {
      if (job.status === "running") {
        finish(job, "error", { message: "Phần xử lý giọng bị dừng. Hãy thử lại, chi tiết nằm trong data/nhat-ky.txt" });
      }
    }
  };
  proc.on("exit", died);
  proc.on("error", died);
  proc.stdin.on("error", () => {});
  state.proc = proc;
}

function finish(job: Job, status: JobStatus, data: Partial<Job>) {
  Object.assign(job, data, { status });
  setTimeout(() => state.jobs.delete(job.id), JOB_TTL).unref();
}

const write = (msg: Record<string, unknown>) => state.proc?.stdin.write(JSON.stringify(msg) + "\n");

/** Gửi một việc cho Python, trả về mã việc để hỏi tiến độ bằng getJob. */
export function runJob(cmd: JobCommand, params: Record<string, unknown>): string {
  if (!state.proc) start();
  const job: Job = { id: randomUUID(), cmd, status: "running" };
  state.jobs.set(job.id, job);
  write({ ...params, id: job.id, cmd });
  return job.id;
}

export const getJob = (id: string): Job | undefined => state.jobs.get(id);
export const cancelJob = (id: string) => write({ id, cmd: "cancel" });
