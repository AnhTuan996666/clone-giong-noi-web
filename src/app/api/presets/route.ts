import { apiRoute } from "@/lib/server/http";
import { listPresets } from "@/lib/server/presets";

// GET /api/presets   danh sách giọng mẫu có sẵn

export const GET = apiRoute(async () => {
  return Response.json(await listPresets());
});
