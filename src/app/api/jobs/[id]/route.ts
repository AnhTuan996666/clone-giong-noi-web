import { UserError } from "@/lib/server/errors";
import { apiRoute, okResponse } from "@/lib/server/http";
import { cancelJob, getJob } from "@/lib/server/worker";

// GET    /api/jobs/<mã việc>   hỏi tiến độ một việc (tạo audio, clone giọng, nghe thử)
// DELETE /api/jobs/<mã việc>   huỷ việc đang chạy

type Params = { id: string };

export const GET = apiRoute<Params>(async (_req, { id }) => {
  const job = getJob(id);
  if (!job) {
    throw new UserError("Không tìm thấy công việc này, có thể web vừa khởi động lại.", 404);
  }
  return Response.json(job);
});

export const DELETE = apiRoute<Params>(async (_req, { id }) => {
  if (getJob(id)?.status === "running") {
    cancelJob(id);
  }
  return okResponse();
});
