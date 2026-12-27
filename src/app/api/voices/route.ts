import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { CLONE_LIMITS } from "@/lib/constants";
import { UserError } from "@/lib/server/errors";
import { joinPath } from "@/lib/server/files";
import { apiRoute } from "@/lib/server/http";
import { TMP } from "@/lib/server/paths";
import { readNumber } from "@/lib/server/validate";
import { listVoices } from "@/lib/server/voices";
import { runJob } from "@/lib/server/worker";

// GET  /api/voices   danh sách giọng đã clone
// POST /api/voices?name=...&consent=1&start=...&pace=...&denoise=...
//      Clone giọng mới. Thân yêu cầu là file âm thanh mẫu.
//      Trả { job: <mã việc> }, trình duyệt hỏi tiến độ ở /api/jobs/<mã việc>.

export const GET = apiRoute(async () => {
  return Response.json(await listVoices());
});

export const POST = apiRoute(async (req) => {
  const query = new URL(req.url).searchParams;
  const name = (query.get("name") ?? "").trim().slice(0, CLONE_LIMITS.nameMax);
  const start = Number(query.get("start")); // giây bắt đầu lấy mẫu trong file

  if (!name) {
    throw new UserError("Chưa đặt tên giọng.");
  }
  if (query.get("consent") !== "1") {
    throw new UserError("Cần xác nhận đây là giọng của bạn, hoặc chủ giọng đã đồng ý.");
  }
  if (!Number.isFinite(start) || start < 0) {
    throw new UserError("Điểm bắt đầu không hợp lệ.");
  }
  if (!req.body) {
    throw new UserError("Chưa có giọng mẫu.");
  }
  const voices = await listVoices();
  if (voices.some((voice) => voice.name === name)) {
    throw new UserError(`Đã có giọng “${name}”. Hãy đặt tên khác.`);
  }

  const uploadedFile = await saveUpload(req.body);
  const job = runJob("clone", {
    file: uploadedFile, // Python xoá file này khi clone xong
    name,
    start,
    consent: true,
    pace: readNumber(query.get("pace"), CLONE_LIMITS.pace),
    denoise: query.get("denoise") !== "0",
  });
  return Response.json({ job });
});

/** Ghi file tải lên vào data/tam. Ghi thẳng ra đĩa từng phần, nên file dài cũng không chiếm RAM. */
async function saveUpload(body: ReadableStream<Uint8Array>): Promise<string> {
  fs.mkdirSync(TMP, { recursive: true });
  const filePath = joinPath(TMP, `${randomUUID()}.tai-len`);

  try {
    const input = Readable.fromWeb(body as unknown as NodeReadableStream);
    await pipeline(input, fs.createWriteStream(filePath));
  } catch (error) {
    fs.rmSync(filePath, { force: true }); // tải lên hỏng giữa chừng: bỏ file dở
    throw error;
  }
  return filePath;
}
