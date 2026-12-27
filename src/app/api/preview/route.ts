import { apiRoute, readJsonBody } from "@/lib/server/http";
import { keepAlive } from "@/lib/server/keep-alive";
import { hasPreview, previewKey } from "@/lib/server/previews";
import { readText } from "@/lib/server/validate";
import { getJob, runJob } from "@/lib/server/worker";

// POST /api/preview   { voice, preset }
// Xin bản nghe thử của một giọng:
// - đã có file thì trả { file: <mã> }, trình duyệt phát ở /api/preview/<mã>;
// - chưa có thì cho Python tạo và trả { job: <mã việc> }, trình duyệt hỏi tiến độ ở /api/jobs/<mã việc>.

/** Bản nghe thử đang tạo: mã bản nghe thử -> mã việc. Bấm liên tục cũng không tạo hai lần. */
const creating = keepAlive("preview", () => new Map<string, string>());

export const POST = apiRoute(async (req) => {
  const body = await readJsonBody(req);
  const voice = readText(body.voice, "Chưa chọn giọng.");
  const preset = Boolean(body.preset);
  const key = previewKey(voice, preset);

  if (await hasPreview(key)) {
    return Response.json({ file: key });
  }

  const runningJob = creating.get(key);
  if (runningJob && getJob(runningJob)?.status === "running") {
    return Response.json({ job: runningJob });
  }

  const job = runJob("preview", { voice, preset, key });
  creating.set(key, job);
  return Response.json({ job });
});
