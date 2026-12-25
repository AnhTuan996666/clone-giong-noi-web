// npm test: chạy test phần Python bằng model giả (tests/fake), không cần model thật.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const python = process.env.CLONE_PYTHON ?? path.join(ROOT, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
const r = spawnSync(python, ["-m", "unittest", "discover", "-s", "tests/python", "-t", "."], {
  cwd: ROOT,
  stdio: "inherit",
  env: { ...process.env, PYTHONIOENCODING: "utf-8" },
});
if (r.error) console.error("Không chạy được Python. Hãy chạy: npm run setup");
process.exit(r.status ?? 1);
