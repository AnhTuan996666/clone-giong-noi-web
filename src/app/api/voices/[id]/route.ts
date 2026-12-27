import { UserError } from "@/lib/server/errors";
import { apiRoute, okResponse } from "@/lib/server/http";
import { isHexId } from "@/lib/server/validate";
import { removeVoice } from "@/lib/server/voices";

// DELETE /api/voices/<mã giọng>   xoá giọng đã clone

type Params = { id: string };

export const DELETE = apiRoute<Params>(async (_req, { id }) => {
  if (!isHexId(id)) {
    throw new UserError("Giọng không hợp lệ.");
  }

  await removeVoice(id);
  return okResponse();
});
