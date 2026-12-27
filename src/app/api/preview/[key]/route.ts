import { fail, guard, sendFile } from "@/lib/server/http";
import { previewFile } from "@/lib/server/previews";
import { isHexId } from "@/lib/server/validate";

export const GET = guard<{ key: string }>(async (req, { params }) => {
  const { key } = await params;
  if (!isHexId(key)) return fail("File không hợp lệ.");
  return sendFile(req, previewFile(key), { type: "audio/mpeg", missing: "Chưa có bản nghe thử." });
});
