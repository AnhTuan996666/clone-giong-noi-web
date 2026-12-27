import { fail, guard } from "@/lib/server/http";
import { isHexId } from "@/lib/server/validate";
import { removeVoice } from "@/lib/server/voices";

export const DELETE = guard<{ id: string }>(async (_req, { params }) => {
  const { id } = await params;
  if (!isHexId(id)) return fail("Giọng không hợp lệ.");
  await removeVoice(id);
  return Response.json({ ok: true });
});
