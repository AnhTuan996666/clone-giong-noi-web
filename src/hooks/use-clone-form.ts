"use client";

import { useShallow } from "zustand/react/shallow";
import { CLONE_LIMITS } from "@/lib/constants";
import { waitJob } from "@/services/jobs-api";
import { speak } from "@/services/speech-api";
import { cloneVoice } from "@/services/voices-api";
import { selectBusy, useAppStore } from "@/stores/app-store";
import { useCloneStore } from "@/stores/clone-store";
import { useVoiceStore } from "@/stores/voice-store";
import { useRecorder } from "./use-recorder";

/**
 * Logic trang Clone giọng: đoạn mẫu (tải lên hoặc thu âm), các tuỳ chọn, gửi clone,
 * rồi đọc thử bằng giọng mới. Dữ liệu nằm trong stores/clone-store; component chỉ việc hiển thị.
 */
export function useCloneForm() {
  const form = useCloneStore(useShallow((s) => ({
    sample: s.sample, start: s.start, name: s.name, consent: s.consent, denoise: s.denoise,
    fast: s.fast, trial: s.trial, error: s.error, results: s.results,
  })));
  const { update, setSample, removeSample } = useCloneStore.getState();
  const busy = useAppStore(selectBusy);

  const pace = form.fast ? CLONE_LIMITS.fastPace : 1;
  // Nhịp nhanh hơn thì cần đoạn mẫu dài hơn, sau đó nén về 8 giây.
  const span = Math.round(CLONE_LIMITS.sampleSeconds * pace * 10) / 10;

  const recorder = useRecorder({
    maxSeconds: span,
    onDone: (blob, seconds) => setSample(blob, "Đoạn vừa thu", seconds),
    onError: (error) => update({ error }),
  });

  const short = form.sample?.seconds != null && form.sample.seconds < CLONE_LIMITS.minSeconds;
  const canClone = !busy && !!form.sample && !short && !!form.name.trim() && form.consent;

  // Đọc câu nghe thử bằng giọng vừa clone. trial: true để file này bị xoá cùng giọng.
  const speakTrial = async (voice: string, text: string) => {
    const { updateResult } = useCloneStore.getState();
    try {
      const { job } = await speak({ text, voice, trial: true });
      const done = await waitJob(job);
      updateResult(voice, { status: "done", file: done?.file });
    } catch (e) {
      updateResult(voice, { status: "error", message: (e as Error).message });
    }
  };

  const clone = () => {
    const { sample, name, start, denoise, consent, trial } = useCloneStore.getState();
    if (!canClone || !sample) return;
    const text = trial.trim();
    useAppStore.getState().runTask(
      "Đang clone giọng…",
      () => cloneVoice(sample.blob, { name: name.trim(), start, pace, denoise, consent }),
      async (job) => {
        const voice = job.voice ?? name.trim();
        useCloneStore.getState().addResult({ name: voice, status: text ? "loading" : "done" });
        await useVoiceStore.getState().fetchVoices(voice);
        if (text) speakTrial(voice, text);
        return null;
      },
    );
  };

  return {
    ...form,
    span, short, busy, canClone, recorder,
    update, removeSample, clone,
    loadFile: (file: File) => setSample(file, file.name),
    setMeasured: (seconds: number) => {
      const { sample } = useCloneStore.getState();
      if (sample) update({ sample: { ...sample, seconds } });
    },
    setFast: (fast: boolean) => update({ fast, start: 0 }),
  };
}
