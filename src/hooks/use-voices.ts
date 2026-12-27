"use client";

import type { Voice } from "@/lib/types";
import { selectBusy, useAppStore } from "@/stores/app-store";
import { usePick } from "@/stores/use-pick";
import { selectVoice, useVoiceStore } from "@/stores/voice-store";

const NO_VOICES: Voice[] = [];

/** Danh sách giọng, giọng đang chọn và thao tác xoá giọng (có hỏi lại). */
export function useVoices() {
  const { presets, removeVoice } = usePick(useVoiceStore, "presets", "removeVoice");
  const voices = useVoiceStore((s) => s.voices) ?? NO_VOICES;
  const selected = useVoiceStore(selectVoice);
  const busy = useAppStore(selectBusy);
  const fail = useAppStore((s) => s.fail);

  const remove = (voice: Voice) => {
    if (confirm(`Xoá giọng “${voice.name}”? Không khôi phục lại được.`)) removeVoice(voice).catch(fail);
  };

  return { voices, presets, selected, busy, remove };
}
