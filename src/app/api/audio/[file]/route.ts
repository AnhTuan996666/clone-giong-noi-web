import { UserError } from "@/lib/server/errors";
import { apiRoute, okResponse, sendFile } from "@/lib/server/http";
import { outputFile, removeOutputs } from "@/lib/server/outputs";
import { isOutputName } from "@/lib/server/validate";

// GET    /api/audio/<tên>.mp3        phát bản đọc (thêm ?tai để tải về máy)
// DELETE /api/audio/<tên>            xoá bản đọc khỏi ổ đĩa

type Params = { file: string };

export const GET = apiRoute<Params>(async (req, { file }) => {
  const name = file.replace(/\.mp3$/, "");
  if (!file.endsWith(".mp3") || !isOutputName(name)) {
    throw new UserError("File không hợp lệ.");
  }

  const wantsDownload = new URL(req.url).searchParams.has("tai");
  return sendFile(req, outputFile(name), {
    type: "audio/mpeg",
    downloadName: wantsDownload ? `giong-noi-${file}` : undefined,
  });
});

export const DELETE = apiRoute<Params>(async (_req, { file }) => {
  if (!isOutputName(file)) {
    throw new UserError("File không hợp lệ.");
  }

  await removeOutputs([file]);
  return okResponse();
});
