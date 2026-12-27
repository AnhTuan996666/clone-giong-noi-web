import { SPEAK_LIMITS as L } from "@/lib/constants";
import { readJson, route } from "@/lib/server/http";
import { outputsDir } from "@/lib/server/paths";
import { clamp, requireText } from "@/lib/server/validate";
import { runJob } from "@/lib/server/worker";

// Đọc văn bản. trial: bản đọc thử ở trang Clone, bị xoá cùng giọng.
export const POST = route(async (req) => {
  const body = await readJson(req);
  const text = requireText(body.text, "Chưa nhập văn bản.");
  const voice = requireText(body.voice, "Chưa chọn giọng.");
  return {
    job: runJob("speak", {
      text, voice,
      preset: !!body.preset,
      trial: !!body.trial,
      trim: body.trim !== false,
      output_dir: outputsDir(),
      speed: clamp(body.speed, L.speed),
      pitch: clamp(body.pitch, L.pitch),
      volume: clamp(body.volume, L.volume),
      pause: clamp(body.pause, L.pause),
    }),
  };
});
