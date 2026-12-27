import { apiRoute, okResponse } from "@/lib/server/http";
import { openFolder } from "@/lib/server/settings";

// POST /api/settings/open   mở thư mục lưu audio trong Explorer

export const POST = apiRoute(async () => {
  openFolder();
  return okResponse();
});
