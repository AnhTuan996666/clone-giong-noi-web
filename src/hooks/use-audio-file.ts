"use client";

import { type Ref, type SyntheticEvent, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { PlayerHandle } from "@/lib/types";

type AudioEvent = SyntheticEvent<HTMLAudioElement>;

/**
 * Phát một file audio bằng thẻ <audio>: theo dõi giây đang phát, độ dài, đang phát hay dừng.
 * `handle`: cho bên ngoài điều khiển (play, pause, toggle) qua ref.
 * `onState`: báo ra ngoài mỗi khi chuyển giữa đang phát và dừng.
 * Gắn `audioRef` và `audioEvents` vào thẻ <audio>.
 */
export function useAudioFile(handle?: Ref<PlayerHandle>, onState?: (playing: boolean) => void) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(NaN);
  const [playing, setPlaying] = useState(false);

  // Chỉ dùng ref nên các hàm này không đổi giữa các lần render.
  const play = () => {
    audioRef.current?.play().catch(() => {});
  };
  const pause = () => {
    audioRef.current?.pause();
  };
  const toggle = () => {
    if (audioRef.current?.paused) play();
    else pause();
  };
  /** Tua đến giây `seconds`, không vượt quá đầu và cuối bài. */
  const seek = (seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, Math.min(seconds, audio.duration || seconds));
  };

  useImperativeHandle(handle, () => ({ play, pause, toggle }));

  useEffect(() => {
    onState?.(playing);
  }, [playing, onState]);

  const audioEvents = {
    // Đổi bài thì trình duyệt bắt đầu nạp lại: đồng hồ về 0.
    onLoadStart: () => {
      setTime(0);
      setLength(NaN);
    },
    onTimeUpdate: (event: AudioEvent) => setTime(event.currentTarget.currentTime),
    onLoadedMetadata: (event: AudioEvent) => setLength(event.currentTarget.duration),
    onDurationChange: (event: AudioEvent) => setLength(event.currentTarget.duration),
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onEnded: () => setPlaying(false),
  };

  return { audioRef, audioEvents, time, length, playing, toggle, seek };
}
