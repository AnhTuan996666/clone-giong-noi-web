import { create } from "zustand";
import type { HistoryItem, Job, LiveStream, QueueItem, SpeakRequest } from "@/lib/types";
import { KEYS } from "@/lib/storage";
import { arrayOf, hasStrings, patchBy, removeBy } from "@/lib/utils";
import { cancelJob } from "@/services/jobs-api";
import { createSpeech } from "@/services/speech-api";
import { useAppStore } from "./app-store";
import { useHistoryStore } from "./history-store";
import { persistFields } from "./persist";

/**
 * Hàng chờ đọc văn bản và phát trực tiếp.
 *
 * - Bấm Tạo lúc nào cũng được: bài mới vào hàng chờ, máy đọc lần lượt từng bài.
 * - Hàng chờ lưu trong trình duyệt nên F5 giữa chừng vẫn theo dõi tiếp (xem hooks/use-queue-sync).
 * - Khi "đi theo" (follow), thanh phát tự phát trực tiếp lần lượt từng bài theo thứ tự bấm Tạo,
 *   kể cả bài đã xong trong lúc đang nghe bài trước. Người dùng tự chọn bài khác thì thôi đi theo.
 */

/** Bài đã xong (hay bị dừng) mà chưa nghe trực tiếp hết. final: bản hoàn chỉnh, null nếu bị dừng. */
interface FinishedItem {
  finalItem: HistoryItem | null;
  total: number;
  at: number;
}

interface QueueState {
  queue: QueueItem[];
  finishedItems: Record<string, FinishedItem>;
  /** Bài đang phát trực tiếp. */
  liveItemId: string | null;
  isFollowing: boolean;

  addToQueue: (request: SpeakRequest) => Promise<void>;
  cancelItem: (item: QueueItem) => void;
  /** Bấm nghe trực tiếp một bài đang tạo. */
  listenLive: (item: QueueItem) => void;
  /** Người dùng tự chọn bài trong lịch sử. */
  stopFollowing: () => void;
  updateProgress: (id: string, step?: number, total?: number) => void;
  /** Một bài đã kết thúc: xong, lỗi hay bị dừng. */
  finishItem: (item: QueueItem, job: Pick<Job, "status" | "file" | "total" | "message">) => void;
  /** Đang đi theo mà không phát gì: phát bài cũ nhất chưa nghe đã có đoạn đọc xong. */
  playNextLive: () => void;
  /** Phát trực tiếp xong một bài: nạp file hoàn chỉnh vào thanh phát để tua và tải. */
  finishLive: () => void;
}

const listenedIds = new Set<string>(); // bài đã nghe trực tiếp xong, hoặc người dùng bỏ qua

export const useQueueStore = create<QueueState>((set, get) => ({
  queue: [],
  finishedItems: {},
  liveItemId: null,
  isFollowing: true,

  async addToQueue(request) {
    const { job } = await createSpeech(request);
    get().queue.forEach((x) => listenedIds.delete(x.id)); // đi theo lại cả các bài đang chờ
    set((s) => ({ queue: [...s.queue, { ...request, text: request.text.trim(), id: job, at: Date.now() }], isFollowing: true }));
  },

  cancelItem(item) {
    cancelJob(item.id);
    // Chưa bắt đầu thì bỏ khỏi hàng chờ ngay; đang tạo thì đợi máy chủ báo đã dừng.
    if (!item.step) set((s) => ({ queue: removeBy(s.queue, "id", item.id) }));
  },

  listenLive(item) {
    listenedIds.delete(item.id);
    set({ isFollowing: true, liveItemId: item.id });
  },

  stopFollowing() {
    get().queue.forEach((q) => listenedIds.add(q.id));
    set({ finishedItems: {}, liveItemId: null, isFollowing: false });
  },

  updateProgress(id, step, total) {
    set((s) => ({ queue: patchBy(s.queue, "id", id, { step, total }) }));
  },

  finishItem(item, job) {
    const { isFollowing, liveItemId } = get();
    const keepForListening = (f: Omit<FinishedItem, "at">) =>
      set((s) => ({ finishedItems: { ...s.finishedItems, [item.id]: { ...f, at: item.at } } }));
    set((s) => ({ queue: removeBy(s.queue, "id", item.id) }));
    if (job.status === "done" && job.file) {
      const { text, voice, speed, pitch, volume } = item;
      const final: HistoryItem = { text, voice, speed, pitch, volume, file: job.file, at: Date.now() };
      useHistoryStore.getState().addHistory(final);
      // Bài xong vẫn được nghe trực tiếp từ các đoạn đã lưu, theo đúng thứ tự.
      if (isFollowing) keepForListening({ finalItem: final, total: job.total ?? 0 });
      return;
    }
    if (liveItemId === item.id) keepForListening({ finalItem: null, total: item.step ?? 0 }); // nghe nốt phần đã đọc
    if (job.status !== "cancelled") useAppStore.getState().showError(job.message || "Có lỗi khi tạo giọng nói.");
  },

  playNextLive() {
    const { isFollowing, liveItemId, queue, finishedItems } = get();
    if (!isFollowing || liveItemId) return;
    const next = [
      ...queue.filter((q) => (q.step ?? 0) > 0).map((q) => ({ id: q.id, at: q.at })),
      ...Object.entries(finishedItems).map(([id, f]) => ({ id, at: f.at })),
    ].sort((a, b) => a.at - b.at).find((c) => !listenedIds.has(c.id));
    if (next) set({ liveItemId: next.id });
  },

  finishLive() {
    const id = get().liveItemId;
    if (!id) return;
    listenedIds.add(id);
    const final = get().finishedItems[id]?.finalItem;
    set((s) => {
      const rest = { ...s.finishedItems };
      delete rest[id];
      return { liveItemId: null, finishedItems: rest };
    });
    if (final) useHistoryStore.getState().setCurrentItem(final);
  },
}));

/** Bài đang phát trực tiếp, cho thanh phát. Trả về đối tượng mới: dùng kèm useShallow. */
export function selectLiveStream({ liveItemId, queue, finishedItems: finished }: QueueState): LiveStream | null {
  if (!liveItemId) return null;
  const q = queue.find((x) => x.id === liveItemId);
  if (q) return { stream: q.id, voice: q.voice, text: q.text, ready: q.step ?? 0, total: q.total ?? 0, done: false };
  const f = finished[liveItemId];
  if (f) return { stream: liveItemId, voice: f.finalItem?.voice ?? "", text: f.finalItem?.text ?? "", ready: f.total, total: f.total, done: true };
  return null;
}

persistFields(useQueueStore, { queue: { key: KEYS.queue, read: arrayOf(hasStrings<QueueItem>("id", "text", "voice")) } });
