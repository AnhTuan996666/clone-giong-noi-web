import { route, sendFile } from "@/lib/server/http";
import { outputFile, removeOutputs } from "@/lib/server/outputs";
import { ensure, isOutputName } from "@/lib/server/validate";

const BAD_FILE = "File không hợp lệ.";

// /api/audio/<tên>.mp3, thêm ?tai để tải về.
export const GET = route<{ file: string }>((req, { file }) => {
  const name = file.replace(/\.mp3$/, "");
  ensure(file.endsWith(".mp3") && isOutputName(name), BAD_FILE);
  const download = new URL(req.url).searchParams.has("tai") ? `giong-noi-${file}` : undefined;
  return sendFile(req, outputFile(name), { type: "audio/mpeg", download });
});

// /api/audio/<tên>: xoá bản đọc khỏi ổ đĩa.
export const DELETE = route<{ file: string }>(async (_req, { file }) => {
  ensure(isOutputName(file), BAD_FILE);
  await removeOutputs([file]);
});
