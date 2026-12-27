"use client";

import type { HistoryItem } from "@/lib/types";
import { usePlayer } from "@/components/player";
import { useAppStore } from "@/stores/app-store";
import { useEditorStore } from "@/stores/editor-store";
import { useHistoryStore } from "@/stores/history-store";
import { useQueueStore } from "@/stores/queue-store";
import { selectVoice, useVoiceStore } from "@/stores/voice-store";

/** Thao tác ở trang Đọc văn bản. */
export function useSpeakActions() {
  const player = usePlayer();
  const fail = useAppStore((s) => s.fail);

  /** Đưa văn bản đang soạn vào hàng chờ. Trả về true nếu máy chủ đã nhận. */
  const generate = async () => {
    const { text, settings } = useEditorStore.getState();
    const voice = selectVoice(useVoiceStore.getState());
    if (!voice || !text.trim()) return false;
    useAppStore.getState().dismiss();
    try {
      await useQueueStore.getState().enqueue({ text, voice: voice.name, preset: voice.preset, ...settings });
      return true;
    } catch (e) {
      fail((e as Error).message);
      return false;
    }
  };

  /** Phát một bài trong lịch sử; bấm lại bài đang nạp thì phát / tạm dừng. */
  const play = (item: HistoryItem) => {
    const { current, setCurrent } = useHistoryStore.getState();
    if (!useQueueStore.getState().streamId && current?.file === item.file) return player.current?.toggle();
    useQueueStore.getState().stopFollow();
    setCurrent({ ...item, auto: true });
  };

  const remove = (item: HistoryItem) => {
    useHistoryStore.getState().deleteItem(item).catch((e: Error) => fail(e.message));
  };

  return { generate, play, remove };
}
