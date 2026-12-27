import { create } from "zustand";
import { CLONE_LIMITS } from "@/lib/constants";
import { patchBy, removeBy } from "@/lib/utils";

/** Đoạn mẫu đã chọn. url: object URL để nghe thử; seconds: null khi chưa đọc được độ dài. */
export interface Sample {
  blob: Blob;
  url: string;
  title: string;
  seconds: number | null;
}

/** Giọng vừa clone trong lần mở trang này, kèm bản đọc thử. */
export interface CloneResult {
  name: string;
  status: "loading" | "done" | "error";
  file?: string;
  message?: string;
  /** Đã tự phát bản đọc thử một lần: quay lại trang thì không tự phát nữa. */
  hasAutoPlayed?: boolean;
}

export const DEFAULT_TRIAL_TEXT = "Xin chào, rất vui được đồng hành cùng bạn. Đây là giọng đọc vừa được clone, hãy nghe thử xem có giống không nhé.";

interface CloneForm {
  sample: Sample | null;
  sampleStart: number;
  voiceName: string;
  hasConsent: boolean;
  shouldDenoise: boolean;
  isFastPace: boolean;
  trialText: string;
  error: string;
}

interface CloneState extends CloneForm {
  results: CloneResult[];
  updateForm: (patch: Partial<CloneForm>) => void;
  /** Nạp đoạn mẫu mới. Trả về false nếu file quá lớn. */
  setSample: (blob: Blob, title: string, seconds?: number | null) => boolean;
  removeSample: () => void;
  /** Sau khi clone xong: xoá form, thêm kết quả lên đầu. */
  addResult: (result: CloneResult) => void;
  updateResult: (name: string, patch: Partial<CloneResult>) => void;
}

// Giữ trong store để chuyển sang trang khác rồi quay lại không mất đoạn mẫu và kết quả.
export const useCloneStore = create<CloneState>((set, get) => ({
  sample: null,
  sampleStart: 0,
  voiceName: "",
  hasConsent: false,
  shouldDenoise: true,
  isFastPace: true,
  trialText: DEFAULT_TRIAL_TEXT,
  error: "",
  results: [],

  updateForm: (patch) => set(patch),

  setSample(blob, title, seconds = null) {
    if (blob.size > CLONE_LIMITS.maxMb * 1e6) {
      set({ error: `File lớn quá, tối đa ${CLONE_LIMITS.maxMb} MB.` });
      return false;
    }
    releaseSample(get().sample);
    set({ sample: { blob, title, seconds, url: URL.createObjectURL(blob) }, sampleStart: 0, error: "" });
    return true;
  },

  removeSample() {
    releaseSample(get().sample);
    set({ sample: null });
  },

  addResult(result) {
    releaseSample(get().sample);
    set((s) => ({
      sample: null, voiceName: "", hasConsent: false,
      results: [result, ...removeBy(s.results, "name", result.name)],
    }));
  },

  updateResult: (name, patch) => set((s) => ({ results: patchBy(s.results, "name", name, patch) })),
}));

function releaseSample(sample: Sample | null) {
  if (sample) URL.revokeObjectURL(sample.url);
}
