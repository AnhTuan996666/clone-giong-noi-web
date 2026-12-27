import { fail, guard, sendFile } from "@/lib/server/http";
import { outputFile, removeOutputs } from "@/lib/server/outputs";
import { isOutputName } from "@/lib/server/validate";

// /api/audio/<tên>.mp3, thêm ?tai để tải về.
export const GET = guard<{ file: string }>(async (req, { params }) => {
  const { file } = await params;
  const name = file.replace(/\.mp3$/, "");
  if (!file.endsWith(".mp3") || !isOutputName(name)) return fail("File không hợp lệ.");
  const download = new URL(req.url).searchParams.has("tai") ? `giong-noi-${file}` : undefined;
  return sendFile(req, outputFile(name), { type: "audio/mpeg", download });
});

// /api/audio/<tên>: xoá bản đọc khỏi ổ đĩa.
export const DELETE = guard<{ file: string }>(async (_req, { params }) => {
  const { file } = await params;
  if (!isOutputName(file)) return fail("File không hợp lệ.");
  await removeOutputs([file]);
  return Response.json({ ok: true });
});
