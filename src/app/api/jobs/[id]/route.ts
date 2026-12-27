import { fail, guard } from "@/lib/server/http";
import { cancelJob, getJob } from "@/lib/server/worker";

export const GET = guard<{ id: string }>(async (_req, { params }) => {
  const job = getJob((await params).id);
  return job ? Response.json(job) : fail("Không tìm thấy công việc này, có thể web vừa khởi động lại.", 404);
});

export const DELETE = guard<{ id: string }>(async (_req, { params }) => {
  const { id } = await params;
  if (getJob(id)?.status === "running") cancelJob(id);
  return Response.json({ ok: true });
});
