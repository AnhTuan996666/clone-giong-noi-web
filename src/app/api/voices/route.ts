import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { CLONE_LIMITS as L } from "@/lib/constants";
import { joinPath } from "@/lib/server/files";
import { route } from "@/lib/server/http";
import { TMP } from "@/lib/server/paths";
import { clamp, ensure } from "@/lib/server/validate";
import { listVoices } from "@/lib/server/voices";
import { runJob } from "@/lib/server/worker";

export const GET = route(() => listVoices());

// Clone giọng. Thân yêu cầu là file âm thanh, ghi thẳng ra đĩa nên file dài không chiếm RAM.
export const POST = route(async (req) => {
  const q = new URL(req.url).searchParams;
  const name = (q.get("name") ?? "").trim().slice(0, L.nameMax);
  const start = Number(q.get("start"));
  ensure(name, "Chưa đặt tên giọng.");
  ensure(q.get("consent") === "1", "Cần xác nhận đây là giọng của bạn, hoặc chủ giọng đã đồng ý.");
  ensure(Number.isFinite(start) && start >= 0, "Điểm bắt đầu không hợp lệ.");
  ensure(req.body, "Chưa có giọng mẫu.");
  ensure(!(await listVoices()).some((v) => v.name === name), `Đã có giọng “${name}”. Hãy đặt tên khác.`);

  fs.mkdirSync(TMP, { recursive: true });
  const file = joinPath(TMP, `${randomUUID()}.tai-len`);
  try {
    await pipeline(Readable.fromWeb(req.body as unknown as NodeReadableStream), fs.createWriteStream(file));
  } catch (e) {
    fs.rmSync(file, { force: true });
    throw e;
  }
  return {
    job: runJob("clone", {
      file, name, start, consent: true,
      pace: clamp(q.get("pace"), L.pace),
      denoise: q.get("denoise") !== "0",
    }),
  };
});
