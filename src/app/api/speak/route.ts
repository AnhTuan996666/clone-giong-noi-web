import { fail, guard, readJson } from "@/lib/server/http";
import { SPEAK_LIMITS as L } from "@/lib/constants";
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
      speed: clamp(speed, L.speed.min, L.speed.max, L.speed.default),
      pitch: clamp(pitch, L.pitch.min, L.pitch.max, L.pitch.default),
      volume: clamp(volume, L.volume.min, L.volume.max, L.volume.default),
      pause: clamp(pause, L.pause.min, L.pause.max, L.pause.default),
    }),
  });
});
