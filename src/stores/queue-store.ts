import { create } from "zustand";
import type { HistoryItem, Job, LiveStream, QueueItem, SpeakRequest } from "@/lib/types";
import { KEYS } from "@/lib/storage";
import { cancelJob } from "@/services/jobs-api";
import { speak } from "@/services/speech-api";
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
interface Finished {
  final: HistoryItem | null;
  total: number;
  at: number;
}

interface QueueState {
  queue: QueueItem[];
  finished: Record<string, Finished>;
  /** Bài đang phát trực tiếp. */
  streamId: string | null;
  follow: boolean;

  enqueue: (request: SpeakRequest) => Promise<void>;
  cancel: (item: QueueItem) => void;
  /** Bấm nghe trực tiếp một bài đang tạo. */
  listen: (item: QueueItem) => void;
  /** Người dùng tự chọn bài trong lịch sử. */
  stopFollow: () => void;
  progress: (id: string, step?: number, total?: number) => void;
  /** Một bài đã kết thúc: xong, lỗi hay bị dừng. */
  settle: (item: QueueItem, job: Pick<Job, "status" | "file" | "total" | "message">) => void;
  /** Đang đi theo mà không phát gì: phát bài cũ nhất chưa nghe đã có đoạn đọc xong. */
  playNext: () => void;
  /** Phát trực tiếp xong một bài: nạp file hoàn chỉnh vào thanh phát để tua và tải. */
  streamEnd: () => void;
}

const played = new Set<string>(); // bài đã nghe trực tiếp xong, hoặc người dùng bỏ qua

export const useQueueStore = create<QueueState>((set, get) => ({
  queue: [],
  finished: {},
  streamId: null,
  follow: true,

  async enqueue(request) {
    const { job } = await speak(request);
    get().queue.forEach((x) => played.delete(x.id)); // đi theo lại cả các bài đang chờ
    set((s) => ({ queue: [...s.queue, { ...request, text: request.text.trim(), id: job, at: Date.now() }], follow: true }));
  },

  cancel(item) {
    cancelJob(item.id);
    // Chưa bắt đầu thì bỏ khỏi hàng chờ ngay; đang tạo thì đợi máy chủ báo đã dừng.
    if (!item.step) set((s) => ({ queue: s.queue.filter((x) => x.id !== item.id) }));
  },

  listen(item) {
    played.delete(item.id);
    set({ follow: true, streamId: item.id });
  },

  stopFollow() {
    get().queue.forEach((q) => played.add(q.id));
    set({ finished: {}, streamId: null, follow: false });
  },

  progress(id, step, total) {
    set((s) => ({ queue: s.queue.map((x) => (x.id === id ? { ...x, step, total } : x)) }));
  },

  settle(item, job) {
    const { follow, streamId } = get();
    set((s) => ({ queue: s.queue.filter((x) => x.id !== item.id) }));
    if (job.status === "done" && job.file) {
      const { text, voice, speed, pitch, volume } = item;
      const final: HistoryItem = { text, voice, speed, pitch, volume, file: job.file, at: Date.now() };
      useHistoryStore.getState().addHistory(final);
      // Bài xong vẫn được nghe trực tiếp từ các đoạn đã lưu, theo đúng thứ tự.
      if (follow) set((s) => ({ finished: { ...s.finished, [item.id]: { final, total: job.total ?? 0, at: item.at } } }));
      return;
    }
    if (streamId === item.id) {
      set((s) => ({ finished: { ...s.finished, [item.id]: { final: null, total: item.step ?? 0, at: item.at } } }));
    }
    if (job.status !== "cancelled") useAppStore.getState().fail(job.message || "Có lỗi khi tạo giọng nói.");
  },

  playNext() {
    const { follow, streamId, queue, finished } = get();
    if (!follow || streamId) return;
    const next = [
      ...queue.filter((q) => (q.step ?? 0) > 0).map((q) => ({ id: q.id, at: q.at })),
      ...Object.entries(finished).map(([id, f]) => ({ id, at: f.at })),
    ].sort((a, b) => a.at - b.at).find((c) => !played.has(c.id));
    if (next) set({ streamId: next.id });
  },

  streamEnd() {
    const id = get().streamId;
    if (!id) return;
    played.add(id);
    const final = get().finished[id]?.final;
    set((s) => {
      const rest = { ...s.finished };
      delete rest[id];
      return { streamId: null, finished: rest };
    });
    if (final) useHistoryStore.getState().setCurrent(final);
  },
}));

/** Bài đang phát trực tiếp, cho thanh phát. Trả về đối tượng mới: dùng kèm useShallow. */
export function selectLive({ streamId, queue, finished }: QueueState): LiveStream | null {
  if (!streamId) return null;
  const q = queue.find((x) => x.id === streamId);
  if (q) return { stream: q.id, voice: q.voice, text: q.text, ready: q.step ?? 0, total: q.total ?? 0, done: false };
  const f = finished[streamId];
  if (f) return { stream: streamId, voice: f.final?.voice ?? "", text: f.final?.text ?? "", ready: f.total, total: f.total, done: true };
  return null;
}

const isQueueItem = (x: unknown): x is QueueItem =>
  typeof x === "object" && x != null && typeof (x as QueueItem).id === "string" && typeof (x as QueueItem).text === "string";

persistFields(useQueueStore, { queue: { key: KEYS.queue, read: (q) => (Array.isArray(q) ? q.filter(isQueueItem) : []) } });
