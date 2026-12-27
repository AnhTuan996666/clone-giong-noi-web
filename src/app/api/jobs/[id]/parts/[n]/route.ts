import path from "node:path";
import { fail, guard, sendFile } from "@/lib/server/http";
import { partsDir } from "@/lib/server/paths";
import { isJobId } from "@/lib/server/validate";

// Từng đoạn đã đọc xong của một lần tạo, để trình phát phát ngay trong lúc đang tạo.
export const GET = guard<{ id: string; n: string }>(async (req, { params }) => {
  const { id, n } = await params;
  if (!isJobId(id) || !/^\d{1,5}$/.test(n)) return fail("Đoạn không hợp lệ.");
  return sendFile(req, path.join(/* turbopackIgnore: true */ partsDir(id), `${Number(n)}.wav`),
    { type: "audio/wav", cache: "no-store", missing: "Đoạn này chưa đọc xong." });
});
