"use client";

import { useShallow } from "zustand/react/shallow";
import { selectBusy, useAppStore } from "@/stores/app-store";
import { selectVoice, useVoiceStore } from "@/stores/voice-store";
import type { Voice } from "@/lib/types";

const NO_VOICES: Voice[] = [];

/** Danh sách giọng, giọng đang chọn và các thao tác trên giọng. */
export function useVoices() {
  const state = useVoiceStore(useShallow((s) => ({
    voices: s.voices ?? NO_VOICES,
    presets: s.presets,
    selected: selectVoice(s),
    select: s.select,
    selectByName: s.selectByName,
  })));
  const busy = useAppStore(selectBusy);
  const fail = useAppStore((s) => s.fail);
  const removeVoice = useVoiceStore((s) => s.removeVoice);

  /** Hỏi lại rồi xoá giọng, cùng các bản đọc thử của giọng đó. */
  const remove = async (voice: Voice) => {
    if (!confirm(`Xoá giọng “${voice.name}”? Không khôi phục lại được.`)) return;
    try {
      await removeVoice(voice);
    } catch (e) {
      fail((e as Error).message);
    }
  };

  return { ...state, busy, remove };
}
