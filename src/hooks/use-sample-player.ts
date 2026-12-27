"use client";

import { type SyntheticEvent, useEffect, useRef, useState } from "react";

interface SamplePlayerOptions {
  /** Giây bắt đầu đoạn mẫu. */
  start: number;
  /** Độ dài đoạn mẫu (giây): nghe tới cuối đoạn thì tự dừng. */
  span: number;
  /** Buộc dừng nghe, vd. khi đang clone. */
  paused: boolean;
  onError: (message: string) => void;
}

/** Nghe thử đúng đoạn mẫu sẽ dùng để clone (từ `start`, dài `span` giây). */
export function useSamplePlayer({ start, span, paused, onError }: SamplePlayerOptions) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (paused) audioRef.current?.pause();
  }, [paused]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      return;
    }
    audio.currentTime = start;
    audio.play().catch(() => onError("Trình duyệt không nghe thử được file này, nhưng vẫn có thể clone."));
  };

  const stop = () => audioRef.current?.pause();

  const audioEvents = {
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    // Tới cuối đoạn mẫu thì dừng.
    onTimeUpdate: (event: SyntheticEvent<HTMLAudioElement>) => {
      if (event.currentTarget.currentTime >= start + span) event.currentTarget.pause();
    },
  };

  return { audioRef, audioEvents, playing, toggle, stop };
}
