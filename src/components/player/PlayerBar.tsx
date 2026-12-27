"use client";

import { useShallow } from "zustand/react/shallow";
import { useHistoryStore } from "@/stores/history-store";
import { selectLiveStream, useQueueStore } from "@/stores/queue-store";
import { Player } from "./Player";
import { usePlayer } from "./PlayerProvider";

// Thanh phát của trang Đọc văn bản: phát trực tiếp bài đang tạo, không thì bài đang chọn trong lịch sử.
export function PlayerBar() {
  const ref = usePlayer();
  const live = useQueueStore(useShallow(selectLiveStream));
  const finishLive = useQueueStore((s) => s.finishLive);
  const currentItem = useHistoryStore((s) => s.currentItem);
  const setIsPlaying = useHistoryStore((s) => s.setIsPlaying);
  return <Player ref={ref} item={live ?? currentItem} onState={setIsPlaying} onStreamEnd={finishLive} />;
}
