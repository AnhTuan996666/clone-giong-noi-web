import { UserError } from "@/lib/server/errors";
import { apiRoute, sendFile } from "@/lib/server/http";
import { previewFile } from "@/lib/server/previews";
import { isHexId } from "@/lib/server/validate";

// GET /api/preview/<mã>   phát bản nghe thử

type Params = { key: string };

export const GET = apiRoute<Params>(async (req, { key }) => {
  if (!isHexId(key)) {
    throw new UserError("File không hợp lệ.");
  }

  return sendFile(req, previewFile(key), {
    type: "audio/mpeg",
    missingMessage: "Chưa có bản nghe thử.",
  });
});
