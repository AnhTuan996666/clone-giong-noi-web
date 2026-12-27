import { apiRoute, readJsonBody } from "@/lib/server/http";
import { getSettings, setOutputDir } from "@/lib/server/settings";

// GET /api/settings   cài đặt hiện tại
// PUT /api/settings   { outputDir }   đổi thư mục lưu audio, trả cài đặt mới

export const GET = apiRoute(async () => {
  return Response.json(getSettings());
});

export const PUT = apiRoute(async (req) => {
  const body = await readJsonBody(req);
  return Response.json(setOutputDir(body.outputDir));
});
