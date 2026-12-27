import { guard } from "@/lib/server/http";
import { openFolder } from "@/lib/server/settings";

// Mở thư mục lưu audio trong Explorer.
export const POST = guard(async () => {
  openFolder();
  return Response.json({ ok: true });
});
