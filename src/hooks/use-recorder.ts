"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface RecorderOptions {
  /** Tự dừng sau số giây này. */
  maxSeconds: number;
  onDone: (blob: Blob, seconds: number) => void;
  /** Không mở được micro. */
  onError: (message: string) => void;
}

/** Thu âm bằng micro. seconds: số giây đã thu, null khi không thu. Rời trang thì tự dừng. */
export function useRecorder({ maxSeconds, onDone, onError }: RecorderOptions) {
  const [seconds, setSeconds] = useState<number | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const options = useRef({ maxSeconds, onDone, onError });
  useEffect(() => { options.current = { maxSeconds, onDone, onError }; });

  const stop = useCallback(() => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);
  useEffect(() => stop, [stop]);

  const toggle = async () => {
    if (recorder.current?.state === "recording") return stop();
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return options.current.onError("Không mở được micro. Hãy cắm micro và bấm Cho phép khi trình duyệt hỏi.");
    }
    const rec = (recorder.current = new MediaRecorder(stream));
    const chunks: Blob[] = [];
    const began = Date.now();
    const passed = () => (Date.now() - began) / 1000;
    const tick = setInterval(() => {
      setSeconds(passed());
      if (passed() >= options.current.maxSeconds && rec.state === "recording") rec.stop();
    }, 200);
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => {
      clearInterval(tick);
      stream.getTracks().forEach((t) => t.stop());
      setSeconds(null);
      options.current.onDone(new Blob(chunks, { type: rec.mimeType }), passed());
    };
    rec.start();
    setSeconds(0);
  };

  return { seconds, recording: seconds != null, toggle, stop };
}

export type Recorder = ReturnType<typeof useRecorder>;
