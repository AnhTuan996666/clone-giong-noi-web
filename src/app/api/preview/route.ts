import { readJson, route } from "@/lib/server/http";
import { keepAlive } from "@/lib/server/keep-alive";
import { hasPreview, previewKey } from "@/lib/server/previews";
import { requireText } from "@/lib/server/validate";
import { getJob, runJob } from "@/lib/server/worker";

// Không tạo hai lần cùng lúc cho một giọng nếu người dùng bấm liên tục.
const pending = keepAlive("preview", () => new Map<string, string>());

// Có sẵn bản nghe thử thì trả { file }, chưa có thì tạo và trả { job }.
export const POST = route(async (req) => {
  const body = await readJson(req);
  const voice = requireText(body.voice, "Chưa chọn giọng.");
  const preset = !!body.preset;
  const key = previewKey(voice, preset);
  if (await hasPreview(key)) return { file: key };
  const running = pending.get(key);
  if (running && getJob(running)?.status === "running") return { job: running };
  const job = runJob("preview", { voice, preset, key });
  pending.set(key, job);
  return { job };
});
