"use client";

import type { HistoryItem } from "@/lib/types";
import { usePlayer } from "@/components/player";
import { useAppStore } from "@/stores/app-store";
import { useEditorStore } from "@/stores/editor-store";
import { useHistoryStore } from "@/stores/history-store";
import { useQueueStore } from "@/stores/queue-store";
import { selectCurrentVoice, useVoiceStore } from "@/stores/voice-store";

/** Thao tác ở trang Đọc văn bản. */
export function useSpeakActions() {
  const player = usePlayer();
  const showError = useAppStore((s) => s.showError);

  /** Đưa văn bản đang soạn vào hàng chờ. Trả về true nếu máy chủ đã nhận. */
  const generate = async () => {
    const { text, settings } = useEditorStore.getState();
    const voice = selectCurrentVoice(useVoiceStore.getState());
    if (!voice || !text.trim()) return false;
    useAppStore.getState().clearNotice();
    try {
      await useQueueStore.getState().addToQueue({ text, voice: voice.name, preset: voice.preset, ...settings });
      return true;
    } catch (e) {
      showError(e);
      return false;
    }
  };

  /** Phát một bài trong lịch sử; bấm lại bài đang nạp thì phát / tạm dừng. */
  const play = (item: HistoryItem) => {
    const { currentItem, setCurrentItem } = useHistoryStore.getState();
    if (!useQueueStore.getState().liveItemId && currentItem?.file === item.file) return player.current?.toggle();
    useQueueStore.getState().stopFollowing();
    setCurrentItem({ ...item, auto: true });
  };

  const remove = (item: HistoryItem) => {
    useHistoryStore.getState().deleteItem(item).catch(showError);
  };

  return { generate, play, remove };
}
