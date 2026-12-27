import { pickFolder } from "@/lib/server/folder-picker";
import { apiRoute } from "@/lib/server/http";

// POST /api/settings/pick
// Mở hộp thoại chọn thư mục trên máy này, trả { path } (null nếu bấm Huỷ). Chưa lưu gì.

export const POST = apiRoute(async () => {
  const path = await pickFolder();
  return Response.json({ path });
});
