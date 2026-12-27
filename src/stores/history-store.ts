import { create } from "zustand";
import type { HistoryItem } from "@/lib/types";
import { HISTORY_MAX } from "@/lib/constants";
import { KEYS } from "@/lib/storage";
import { arrayOf, hasStrings, removeBy } from "@/lib/utils";
import { deleteAudio } from "@/services/speech-api";
import { persistFields } from "./persist";

interface HistoryState {
  /** Các bản đã đọc, mới nhất trước. */
  history: HistoryItem[];
  /** Bản đang nạp trong thanh phát. */
  current: HistoryItem | null;
  playing: boolean;

  addHistory: (item: HistoryItem) => void;
  setCurrent: (item: HistoryItem | null) => void;
  setPlaying: (playing: boolean) => void;
  /** Xoá khỏi lịch sử và xoá luôn file trên ổ. */
  deleteItem: (item: HistoryItem) => Promise<void>;
}

export const useHistoryStore = create<HistoryState>((set) => ({
  history: [],
  current: null,
  playing: false,

  addHistory: (item) => set((s) => ({ history: [item, ...s.history].slice(0, HISTORY_MAX) })),
  setCurrent: (current) => set({ current }),
  setPlaying: (playing) => set({ playing }),

  async deleteItem(item) {
    set((s) => ({
      history: removeBy(s.history, "file", item.file),
      current: s.current?.file === item.file ? null : s.current,
    }));
    await deleteAudio(item.file);
  },
}));

persistFields(useHistoryStore, { history: { key: KEYS.history, read: arrayOf(hasStrings<HistoryItem>("file", "text", "voice")) } },
  // Nạp sẵn bài mới nhất vào thanh phát, không tự phát.
  (s) => { if (s.history[0] && !s.current) useHistoryStore.setState({ current: s.history[0] }); });
