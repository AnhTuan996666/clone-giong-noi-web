import { fail, guard, readJson } from "@/lib/server/http";
import { outputsDir } from "@/lib/server/paths";
import { clamp } from "@/lib/server/validate";
import { runJob } from "@/lib/server/worker";

// Đọc văn bản. trial: bản đọc thử ở trang Clone, bị xoá cùng giọng.
export const POST = guard(async (req) => {
  const { text, voice, preset, speed, pitch, volume, trim, pause, trial } = await readJson(req);
  if (typeof text !== "string" || !text.trim()) return fail("Chưa nhập văn bản.");
  if (typeof voice !== "string" || !voice) return fail("Chưa chọn giọng.");
  return Response.json({
    job: runJob("speak", {
      text, voice, preset: !!preset, trial: !!trial, trim: trim !== false,
      output_dir: outputsDir(),
      speed: clamp(speed, 0.5, 2, 1),
      pitch: clamp(pitch, -12, 12, 0),
      volume: clamp(volume, 0, 2, 1),
      pause: clamp(pause, 0, 1.5, 0.15),
    }),
  });
});
