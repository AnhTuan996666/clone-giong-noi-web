"use client";

import { useShallow } from "zustand/react/shallow";
import { useHistoryStore } from "@/stores/history-store";
import { selectLive, useQueueStore } from "@/stores/queue-store";
import { Player } from "./Player";
import { usePlayer } from "./PlayerProvider";

// Thanh phát của trang Đọc văn bản: phát trực tiếp bài đang tạo, không thì bài đang chọn trong lịch sử.
export function PlayerBar() {
  const ref = usePlayer();
  const live = useQueueStore(useShallow(selectLive));
  const streamEnd = useQueueStore((s) => s.streamEnd);
  const current = useHistoryStore((s) => s.current);
  const setPlaying = useHistoryStore((s) => s.setPlaying);
  return <Player ref={ref} item={live ?? current} onState={setPlaying} onStreamEnd={streamEnd} />;
}
