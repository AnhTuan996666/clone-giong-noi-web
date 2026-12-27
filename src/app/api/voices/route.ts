import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { pipeline } from "node:stream/promises";
import { CLONE_LIMITS as L } from "@/lib/constants";
import { fail, guard } from "@/lib/server/http";
import { TMP } from "@/lib/server/paths";
import { clamp } from "@/lib/server/validate";
import { listVoices } from "@/lib/server/voices";
import { runJob } from "@/lib/server/worker";

export const GET = guard(async () => Response.json(await listVoices()));

// Clone giọng. Thân yêu cầu là file âm thanh, ghi thẳng ra đĩa nên file dài không chiếm RAM.
export const POST = guard(async (req) => {
  const q = new URL(req.url).searchParams;
  const name = (q.get("name") ?? "").trim().slice(0, L.nameMax);
  const start = Number(q.get("start"));
  if (!name) return fail("Chưa đặt tên giọng.");
  if (q.get("consent") !== "1") return fail("Cần xác nhận đây là giọng của bạn, hoặc chủ giọng đã đồng ý.");
  if (!Number.isFinite(start) || start < 0) return fail("Điểm bắt đầu không hợp lệ.");
  if (!req.body) return fail("Chưa có giọng mẫu.");
  if ((await listVoices()).some((v) => v.name === name)) return fail(`Đã có giọng “${name}”. Hãy đặt tên khác.`);

  fs.mkdirSync(TMP, { recursive: true });
  const file = path.join(TMP, `${randomUUID()}.tai-len`);
  try {
    await pipeline(Readable.fromWeb(req.body as unknown as NodeReadableStream), fs.createWriteStream(file));
  } catch (e) {
    fs.rmSync(file, { force: true });
    throw e;
  }
  return Response.json({
    job: runJob("clone", {
      file, name, start, consent: true,
      pace: clamp(q.get("pace"), 1, L.maxPace, 1),
      denoise: q.get("denoise") !== "0",
    }),
  });
});
