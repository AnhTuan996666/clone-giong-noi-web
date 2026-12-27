"use client";

import type { Voice } from "@/lib/types";
import { selectIsBusy, useAppStore } from "@/stores/app-store";
import { usePick } from "@/hooks/use-pick";
import { selectCurrentVoice, useVoiceStore } from "@/stores/voice-store";

const NO_VOICES: Voice[] = [];

/** Danh sách giọng, giọng đang chọn và thao tác xoá giọng (có hỏi lại). */
export function useVoices() {
  const { presets, removeVoice } = usePick(useVoiceStore, "presets", "removeVoice");
  const voices = useVoiceStore((s) => s.voices) ?? NO_VOICES;
  const selected = useVoiceStore(selectCurrentVoice);
  const busy = useAppStore(selectIsBusy);
  const showError = useAppStore((s) => s.showError);

  const remove = (voice: Voice) => {
    if (confirm(`Xoá giọng “${voice.name}”? Không khôi phục lại được.`)) removeVoice(voice).catch(showError);
  };

  return { voices, presets, selected, busy, remove };
}
