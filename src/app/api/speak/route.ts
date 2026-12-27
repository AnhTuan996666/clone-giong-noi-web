import { SPEAK_LIMITS } from "@/lib/constants";
import { getOutputDir } from "@/lib/server/config";
import { apiRoute, readJsonBody } from "@/lib/server/http";
import { readNumber, readText } from "@/lib/server/validate";
import { runJob } from "@/lib/server/worker";

// POST /api/speak   { text, voice, preset, trial, trim, speed, pitch, volume, pause }
// Đọc văn bản thành audio. Trả { job: <mã việc> }, trình duyệt hỏi tiến độ ở /api/jobs/<mã việc>.

export const POST = apiRoute(async (req) => {
  const body = await readJsonBody(req);
  const text = readText(body.text, "Chưa nhập văn bản.");
  const voice = readText(body.voice, "Chưa chọn giọng.");

  const job = runJob("speak", {
    text,
    voice,
    preset: Boolean(body.preset), // giọng mẫu hay giọng đã clone
    trial: Boolean(body.trial), // bản đọc thử ở trang Clone, bị xoá cùng giọng
    trim: body.trim !== false, // cắt bớt khoảng lặng đầu cuối, mặc định có
    output_dir: getOutputDir(),
    speed: readNumber(body.speed, SPEAK_LIMITS.speed),
    pitch: readNumber(body.pitch, SPEAK_LIMITS.pitch),
    volume: readNumber(body.volume, SPEAK_LIMITS.volume),
    pause: readNumber(body.pause, SPEAK_LIMITS.pause),
  });
  return Response.json({ job });
});
