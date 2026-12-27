import { joinPath } from "@/lib/server/files";
import { route, sendFile } from "@/lib/server/http";
import { partsDir } from "@/lib/server/paths";
import { ensure, isJobId } from "@/lib/server/validate";

// Từng đoạn đã đọc xong của một lần tạo, để trình phát phát ngay trong lúc đang tạo.
export const GET = route<{ id: string; n: string }>((req, { id, n }) => {
  ensure(isJobId(id) && /^\d{1,5}$/.test(n), "Đoạn không hợp lệ.");
  return sendFile(req, joinPath(partsDir(id), `${Number(n)}.wav`),
    { type: "audio/wav", cache: "no-store", missing: "Đoạn này chưa đọc xong." });
});
