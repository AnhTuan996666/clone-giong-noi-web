import type { Job } from "@/lib/types";
import { JOB_POLL_MS } from "@/lib/constants";
import { ApiError, apiFetch, sleep } from "./api-client";

// Việc nền chạy trên máy chủ: clone, đọc văn bản, nghe thử.

export const getJob = (id: string) => apiFetch<Job>(`/api/jobs/${id}`);

/** Dừng việc. Việc đã xong hay không còn thì thôi, không báo lỗi. */
export const cancelJob = (id: string) => apiFetch(`/api/jobs/${id}`, { method: "DELETE" }).catch(() => {});

export interface WaitOptions {
  /** Gọi mỗi lần việc còn đang chạy. */
  onProgress?: (job: Job) => void;
  /** Trả false thì thôi hỏi, waitForJob trả về null. */
  isStillNeeded?: () => boolean;
  intervalMs?: number;
}

/** Hỏi tiến độ cho đến khi xong. Trả về việc đã xong; ném ApiError nếu lỗi hay bị dừng. */
export async function waitForJob(id: string, { onProgress, isStillNeeded = () => true, intervalMs = JOB_POLL_MS }: WaitOptions = {}): Promise<Job | null> {
  for (;;) {
    const job = await getJob(id);
    if (!isStillNeeded()) return null;
    if (job.status === "done") return job;
    if (job.status === "cancelled") throw new ApiError("Đã dừng.", { cancelled: true });
    if (job.status !== "running") throw new ApiError(job.message || "Có lỗi, hãy thử lại.");
    onProgress?.(job);
    await sleep(intervalMs);
  }
}
