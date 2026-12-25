"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { waitJob } from "@/lib/client/api";

/**
 * Chạy một việc nền (clone giọng) và theo dõi tiến độ. Mỗi lúc chỉ một việc.
 * run(nhãn, gửi yêu cầu → { job }, khi xong(job) → câu thông báo hoặc null)
 */
export default function useJobRunner() {
  const [job, setJob] = useState(null);
  const [notice, setNotice] = useState(null); // { text, error }
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const run = useCallback(async (label, request, onDone) => {
    setNotice(null);
    setJob({ label });
    let text = null, error = false;
    try {
      const { job: id } = await request();
      setJob({ id, label });
      const done = await waitJob(id, {
        every: 500,
        stillWanted: () => alive.current,
        onProgress: (j) => setJob((old) => ({ ...old, ...j, label })),
      });
      if (done) text = await onDone(done);
    } catch (e) {
      text = e.message;
      error = !e.cancelled;
    }
    if (!alive.current) return;
    setJob(null);
    if (text) setNotice({ text, error });
  }, []);

  return { job, notice, setNotice, run };
}
