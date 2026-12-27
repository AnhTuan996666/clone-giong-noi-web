import { route } from "@/lib/server/http";
import { ensure, isHexId } from "@/lib/server/validate";
import { removeVoice } from "@/lib/server/voices";

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  ensure(isHexId(id), "Giọng không hợp lệ.");
  await removeVoice(id);
});
