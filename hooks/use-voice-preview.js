"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { postJson, waitJob } from "@/lib/client/api";

/**
 * Nghe thử giọng: lần đầu nhờ máy đọc một câu mẫu, các lần sau phát lại file đã lưu.
 * state: { id, status: "loading" | "playing" | "error", message }
 */
export default function useVoicePreview(active) {
  const [state, setState] = useState({ id: null, status: null });
  const player = useRef();
  const wanted = useRef(null); // giọng người dùng đang muốn nghe; đổi ý thì bỏ kết quả cũ

  const stop = useCallback(() => {
    wanted.current = null;
    player.current?.pause();
    setState({ id: null, status: null });
  }, []);
  useEffect(() => { if (!active) stop(); }, [active, stop]);
  useEffect(() => stop, [stop]);

  const toggle = async (v) => {
    if (state.id === v.id && state.status !== "error") return stop();
    player.current?.pause();
    wanted.current = v.id;
    setState({ id: v.id, status: "loading" });
    const still = () => wanted.current === v.id;
    try {
      let { file, job } = await postJson("/api/preview", { voice: v.name, preset: !!v.preset });
      if (job) file = (await waitJob(job, { stillWanted: still }))?.file;
      if (!still() || !file) return;
      const a = (player.current = new Audio(`/api/preview/${file}`));
      a.onended = () => { if (still()) stop(); };
      await a.play();
      setState({ id: v.id, status: "playing" });
    } catch (e) {
      if (still()) setState({ id: v.id, status: "error", message: e.message });
    }
  };
  return { state, toggle };
}
