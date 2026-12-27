import { fail, guard, readJson } from "@/lib/server/http";
import { hasPreview, previewKey } from "@/lib/server/previews";
import { getJob, runJob } from "@/lib/server/worker";

// Không tạo hai lần cùng lúc cho một giọng nếu người dùng bấm liên tục.
const g = globalThis as typeof globalThis & { __cloneGiongPreview?: Map<string, string> };
const pending = (g.__cloneGiongPreview ??= new Map());

// Có sẵn bản nghe thử thì trả { file }, chưa có thì tạo và trả { job }.
export const POST = guard(async (req) => {
  const { voice, preset } = await readJson(req);
  if (typeof voice !== "string" || !voice) return fail("Chưa chọn giọng.");
  const key = previewKey(voice, !!preset);
  if (await hasPreview(key)) return Response.json({ file: key });
  const running = pending.get(key);
  if (running && getJob(running)?.status === "running") return Response.json({ job: running });
  const job = runJob("preview", { voice, preset: !!preset, key });
  pending.set(key, job);
  return Response.json({ job });
});
