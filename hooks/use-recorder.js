"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Thu âm bằng micro, tự dừng sau maxSeconds.
 * onDone(blob, số giây) khi dừng; onError(câu báo lỗi) khi không mở được micro.
 * seconds: số giây đã thu, null khi không thu.
 */
export default function useRecorder({ maxSeconds, onDone, onError }) {
  const [seconds, setSeconds] = useState(null);
  const recorder = useRef();
  const cb = useRef();
  cb.current = { onDone, onError, maxSeconds };

  const stop = useCallback(() => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);
  useEffect(() => stop, [stop]);

  const toggle = async () => {
    if (recorder.current?.state === "recording") return stop();
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return cb.current.onError("Không mở được micro. Hãy cắm micro và bấm Cho phép khi trình duyệt hỏi.");
    }
    const rec = (recorder.current = new MediaRecorder(stream));
    const chunks = [];
    const began = Date.now();
    const passed = () => (Date.now() - began) / 1000;
    const tick = setInterval(() => {
      setSeconds(passed());
      if (passed() >= cb.current.maxSeconds && rec.state === "recording") rec.stop();
    }, 200);
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => {
      clearInterval(tick);
      stream.getTracks().forEach((t) => t.stop());
      setSeconds(null);
      cb.current.onDone(new Blob(chunks, { type: rec.mimeType }), passed());
    };
    rec.start();
    setSeconds(0);
  };

  return { seconds, recording: seconds != null, toggle, stop };
}
