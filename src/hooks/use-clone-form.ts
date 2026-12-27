"use client";

import { CLONE_LIMITS } from "@/lib/constants";
import { errorMessage } from "@/lib/utils";
import { waitForJob } from "@/services/jobs-api";
import { createSpeech } from "@/services/speech-api";
import { cloneVoice } from "@/services/voices-api";
import { selectIsBusy, useAppStore } from "@/stores/app-store";
import { useCloneStore } from "@/stores/clone-store";
import { usePick } from "@/hooks/use-pick";
import { useVoiceStore } from "@/stores/voice-store";
import { useRecorder } from "./use-recorder";

/**
 * Logic trang Clone giọng: đoạn mẫu (tải lên hoặc thu âm), các tuỳ chọn, gửi clone,
 * rồi đọc thử bằng giọng mới. Dữ liệu nằm trong stores/clone-store; component chỉ việc hiển thị.
 */
export function useCloneForm() {
  const form = usePick(useCloneStore, "sample", "sampleStart", "voiceName", "hasConsent", "shouldDenoise", "isFastPace", "trialText", "error", "results",
    "updateForm", "setSample", "removeSample");
  const { updateForm, setSample } = form;
  const busy = useAppStore(selectIsBusy);

  const pace = form.isFastPace ? CLONE_LIMITS.fastPace : 1;
  // Nhịp nhanh hơn thì cần đoạn mẫu dài hơn, sau đó nén về 8 giây.
  const span = Math.round(CLONE_LIMITS.sampleSeconds * pace * 10) / 10;

  const recorder = useRecorder({
    maxSeconds: span,
    onDone: (blob, seconds) => setSample(blob, "Đoạn vừa thu", seconds),
    onError: (error) => updateForm({ error }),
  });

  const short = form.sample?.seconds != null && form.sample.seconds < CLONE_LIMITS.minSeconds;
  const canClone = !busy && !!form.sample && !short && !!form.voiceName.trim() && form.hasConsent;

  // Đọc câu nghe thử bằng giọng vừa clone. trial: true để file này bị xoá cùng giọng.
  const speakTrial = async (voice: string, text: string) => {
    const { updateResult } = useCloneStore.getState();
    try {
      const { job } = await createSpeech({ text, voice, trial: true });
      const done = await waitForJob(job);
      updateResult(voice, { status: "done", file: done?.file });
    } catch (e) {
      updateResult(voice, { status: "error", message: errorMessage(e) });
    }
  };

  const clone = () => {
    const { sample, voiceName, sampleStart, shouldDenoise, hasConsent, trialText } = useCloneStore.getState();
    if (!canClone || !sample) return;
    const text = trialText.trim();
    useAppStore.getState().runTask(
      "Đang clone giọng…",
      () => cloneVoice(sample.blob, { name: voiceName.trim(), start: sampleStart, pace, denoise: shouldDenoise, consent: hasConsent }),
      async (job) => {
        const voice = job.voice ?? voiceName.trim();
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
    clone,
    loadFile: (file: File) => setSample(file, file.name),
    setMeasured: (seconds: number) => {
      const { sample } = useCloneStore.getState();
      if (sample) updateForm({ sample: { ...sample, seconds } });
    },
    setFast: (fast: boolean) => updateForm({ isFastPace: fast, sampleStart: 0 }),
  };
}
