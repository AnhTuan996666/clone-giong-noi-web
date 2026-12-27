import { create } from "zustand";
import type { Job, JobRef, Notice } from "@/lib/types";
import { waitJob } from "@/services/jobs-api";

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
  notify: (text: string) => void;
  fail: (text: string) => void;
  dismiss: () => void;
  /** Đổi màn hình: ẩn thông báo cũ, trừ khi đang có việc chạy. */
  leaveView: () => void;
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
  notify: (text) => set({ notice: { text, error: false } }),
  fail: (text) => set({ notice: { text, error: true } }),
  dismiss: () => set({ notice: null }),
  leaveView: () => { if (!get().task) set({ notice: null }); },

  async runTask(label, start, onDone) {
    set({ notice: null, task: { label } });
    let text: string | null = null;
    let error = false;
    try {
      const { job: id } = await start();
      set({ task: { id, label } });
      const done = await waitJob(id, {
        every: 500,
        onProgress: (job) => set((s) => ({ task: { ...s.task, ...job, label } })),
      });
      if (done) text = await onDone(done);
    } catch (e) {
      text = e instanceof Error ? e.message : String(e);
      error = !(e as { cancelled?: boolean }).cancelled;
    }
    set({ task: null, notice: text ? { text, error } : null });
  },
}));

export const selectBusy = (s: AppState) => s.task != null;
