import { create } from "zustand";
import type { SpeakSettings } from "@/lib/types";
import { SPEAK_LIMITS } from "@/lib/constants";
import { KEYS } from "@/lib/storage";
import { persistFields } from "./persist";

export const DEFAULT_SETTINGS: SpeakSettings = {
  speed: SPEAK_LIMITS.speed.default,
  pitch: SPEAK_LIMITS.pitch.default,
  volume: SPEAK_LIMITS.volume.default,
};

const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof SpeakSettings)[];

/** Chỉ lấy các cài đặt còn trên giao diện, bỏ giá trị cũ đã lưu như pause, trim. */
function readSettings(saved: unknown): SpeakSettings {
  const s = (saved ?? {}) as Partial<Record<keyof SpeakSettings, unknown>>;
  return Object.fromEntries(SETTING_KEYS.map((k) => {
    const v = s[k];
    return [k, typeof v === "number" && Number.isFinite(v) ? v : DEFAULT_SETTINGS[k]];
  })) as unknown as SpeakSettings;
}

interface EditorState {
  /** Văn bản đang soạn. */
  text: string;
  settings: SpeakSettings;
  setText: (text: string) => void;
  setSetting: (key: keyof SpeakSettings, value: number) => void;
  resetSettings: () => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  text: "",
  settings: DEFAULT_SETTINGS,
  setText: (text) => set({ text }),
  setSetting: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),
  resetSettings: () => set({ settings: DEFAULT_SETTINGS }),
}));

export const selectHasChangedSettings = (s: EditorState) => SETTING_KEYS.some((k) => s.settings[k] !== DEFAULT_SETTINGS[k]);

persistFields(useEditorStore, {
  text: { key: KEYS.text, read: (v) => (typeof v === "string" ? v : "") },
  settings: { key: KEYS.settings, read: readSettings },
});
