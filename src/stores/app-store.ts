import { create } from "zustand";
import type { Job, JobRef, Notice } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { ApiError } from "@/services/api-client";
import { waitForJob } from "@/services/jobs-api";

/** Việc nền đang chạy (clone giọng). Mỗi lúc chỉ một việc. */
export interface Task extends Partial<Job> {
  label: string;
}

export type LibraryTab = "library" | "mine";
export type SpeakTab = "settings" | "history";

interface AppState {
  notice: Notice | null;
  task: Task | null;
  libraryTab: LibraryTab;
  speakTab: SpeakTab;

  setLibraryTab: (tab: LibraryTab) => void;
  setSpeakTab: (tab: SpeakTab) => void;
  showNotice: (text: string) => void;
  /** Báo lỗi. Nhận câu báo hoặc lỗi bất kỳ, nên dùng thẳng được trong .catch(showError). */
  showError: (error: unknown) => void;
  clearNotice: () => void;
  /** Đổi màn hình: ẩn thông báo cũ, trừ khi đang có việc chạy. */
  clearNoticeOnLeave: () => void;
  /**
   * Chạy một việc nền và theo dõi tiến độ.
   * start() gửi yêu cầu; onDone(việc đã xong) trả về câu thông báo hoặc null.
   */
  runTask: (label: string, start: () => Promise<JobRef>, onDone: (job: Job) => Promise<string | null>) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  notice: null,
  task: null,
  libraryTab: "library",
  speakTab: "settings",

  setLibraryTab: (libraryTab) => set({ libraryTab }),
  setSpeakTab: (speakTab) => set({ speakTab }),
  showNotice: (text) => set({ notice: { text, error: false } }),
  showError: (error) => set({ notice: { text: errorMessage(error), error: true } }),
  clearNotice: () => set({ notice: null }),
  clearNoticeOnLeave: () => { if (!get().task) set({ notice: null }); },

  async runTask(label, start, onDone) {
    set({ notice: null, task: { label } });
    let text: string | null = null;
    let error = false;
    try {
      const { job: id } = await start();
      set({ task: { id, label } });
      const done = await waitForJob(id, {
        intervalMs: 500,
        onProgress: (job) => set((s) => ({ task: { ...s.task, ...job, label } })),
      });
      if (done) text = await onDone(done);
    } catch (e) {
      text = errorMessage(e);
      error = !(e instanceof ApiError && e.cancelled);
    }
    set({ task: null, notice: text ? { text, error } : null });
  },
}));

export const selectIsBusy = (s: AppState) => s.task != null;
