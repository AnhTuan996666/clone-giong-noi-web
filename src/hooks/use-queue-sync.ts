"use client";

import { useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import type { Job } from "@/lib/types";
import { JOB_POLL_MS } from "@/lib/constants";
import { ApiError } from "@/services/api-client";
import { getJob } from "@/services/jobs-api";
import { useQueueStore } from "@/stores/queue-store";

const RESTARTED = "Web vừa khởi động lại nên bài đang tạo bị dừng. Hãy bấm Tạo lại.";

/**
 * Theo dõi tiến độ hàng chờ đọc văn bản với máy chủ và tự phát bài kế tiếp.
 * Gắn một lần trong khung web để vẫn chạy khi chuyển sang trang khác.
 */
export function useQueueSync() {
  const count = useQueueStore((s) => s.queue.length);

  useEffect(() => {
    if (!count) return;
    let stop = false;
    let leaving = false; // trang đang tải lại: không sửa hàng chờ đã lưu nữa
    const leave = () => { leaving = true; };
    window.addEventListener("pagehide", leave);

    const tick = async () => {
      for (const item of useQueueStore.getState().queue) {
        let job: Pick<Job, "status" | "step" | "total" | "file" | "message">;
        try {
          job = await getJob(item.id);
        } catch (e) {
          // Mất kết nối (mạng chập chờn, hoặc F5 huỷ yêu cầu đang dở): giữ bài, lần sau hỏi lại.
          if (!(e instanceof ApiError) || e.status !== 404) continue;
          job = { status: "error", message: RESTARTED }; // máy chủ không còn biết việc này
        }
        if (stop || leaving) return;
        const store = useQueueStore.getState();
        if (job.status !== "running") store.finishItem(item, job);
        else if (job.step !== item.step || job.total !== item.total) store.updateProgress(item.id, job.step, job.total);
      }
    };
    const timer = setInterval(tick, JOB_POLL_MS);
    tick();
    return () => {
      stop = true;
      clearInterval(timer);
      window.removeEventListener("pagehide", leave);
    };
  }, [count]);

  const [queue, finishedItems, isFollowing, liveItemId] = useQueueStore(useShallow((s) => [s.queue, s.finishedItems, s.isFollowing, s.liveItemId] as const));
  useEffect(() => { useQueueStore.getState().playNextLive(); }, [queue, finishedItems, isFollowing, liveItemId]);
}
