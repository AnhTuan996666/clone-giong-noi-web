import { UserError } from "@/lib/server/errors";
import { joinPath } from "@/lib/server/files";
import { apiRoute, sendFile } from "@/lib/server/http";
import { partsDir } from "@/lib/server/paths";
import { isJobId } from "@/lib/server/validate";

// GET /api/jobs/<mã việc>/parts/<số>
// Một đoạn đã đọc xong của lần tạo đang chạy, để trình duyệt phát ngay không chờ cả bài.

type Params = { id: string; n: string };

export const GET = apiRoute<Params>(async (req, { id, n: partNumber }) => {
  if (!isJobId(id) || !/^\d{1,5}$/.test(partNumber)) {
    throw new UserError("Đoạn không hợp lệ.");
  }

  const partFile = joinPath(partsDir(id), `${Number(partNumber)}.wav`);
  return sendFile(req, partFile, {
    type: "audio/wav",
    cache: "no-store",
    missingMessage: "Đoạn này chưa đọc xong.",
  });
});
