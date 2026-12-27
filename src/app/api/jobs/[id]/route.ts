import { route } from "@/lib/server/http";
import { ensure } from "@/lib/server/validate";
import { cancelJob, getJob } from "@/lib/server/worker";

export const GET = route<{ id: string }>((_req, { id }) => {
  const job = getJob(id);
  ensure(job, "Không tìm thấy công việc này, có thể web vừa khởi động lại.", 404);
  return job;
});

export const DELETE = route<{ id: string }>((_req, { id }) => {
  if (getJob(id)?.status === "running") cancelJob(id);
});
