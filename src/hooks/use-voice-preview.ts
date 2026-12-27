"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Voice } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { waitForJob } from "@/services/jobs-api";
import { getPreviewUrl } from "@/lib/media-urls";
import { createPreview } from "@/services/voices-api";

export interface PreviewState {
  id: string | null;
  status: "loading" | "playing" | "error" | null;
  message?: string;
}

const IDLE: PreviewState = { id: null, status: null };

/**
 * Nghe thử giọng: lần đầu nhờ máy đọc một câu mẫu, các lần sau phát lại file đã lưu.
 * active = false thì dừng (vd. đóng hộp thoại chọn giọng).
 */
export function useVoicePreview(active = true) {
  const [state, setState] = useState<PreviewState>(IDLE);
  const player = useRef<HTMLAudioElement | null>(null);
  const wanted = useRef<string | null>(null); // giọng người dùng đang muốn nghe; đổi ý thì bỏ kết quả cũ

  /** Tắt tiếng và bỏ yêu cầu đang chờ. */
  const silence = useCallback(() => {
    wanted.current = null;
    player.current?.pause();
  }, []);
  const stop = useCallback(() => {
    silence();
    setState(IDLE);
  }, [silence]);

  // Bị tắt (vd. đóng hộp thoại): về trạng thái nghỉ ngay trong lúc render, còn tiếng thì dừng trong effect.
  const [wasActive, setWasActive] = useState(active);
  if (active !== wasActive) {
    setWasActive(active);
    if (!active) setState(IDLE);
  }
  useEffect(() => { if (!active) silence(); }, [active, silence]);
  useEffect(() => silence, [silence]);

  const toggle = async (voice: Voice) => {
    if (state.id === voice.id && state.status !== "error") return stop();
    player.current?.pause();
    wanted.current = voice.id;
    setState({ id: voice.id, status: "loading" });
    const still = () => wanted.current === voice.id;
    try {
      const res = await createPreview(voice);
      const file = res.job ? (await waitForJob(res.job, { isStillNeeded: still }))?.file : res.file;
      if (!still() || !file) return;
      const audio = (player.current = new Audio(getPreviewUrl(file)));
      audio.onended = () => { if (still()) stop(); };
      await audio.play();
      setState({ id: voice.id, status: "playing" });
    } catch (e) {
      if (still()) setState({ id: voice.id, status: "error", message: errorMessage(e) });
    }
  };

  return { state, toggle };
}
