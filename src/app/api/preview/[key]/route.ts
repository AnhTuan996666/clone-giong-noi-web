import { route, sendFile } from "@/lib/server/http";
import { previewFile } from "@/lib/server/previews";
import { ensure, isHexId } from "@/lib/server/validate";

export const GET = route<{ key: string }>((req, { key }) => {
  ensure(isHexId(key), "File không hợp lệ.");
  return sendFile(req, previewFile(key), { type: "audio/mpeg", missing: "Chưa có bản nghe thử." });
});
