import { create } from "zustand";
import type { Voice } from "@/lib/types";
import { KEYS } from "@/lib/storage";
import { deleteVoice, getPresets, getVoices } from "@/services/voices-api";
import { persistFields } from "./persist";

interface VoiceState {
  /** Giọng đã clone. null khi chưa nạp xong. */
  voices: Voice[] | null;
  presets: Voice[];
  /** Giọng đang chọn, nhớ qua F5. */
  selectedId: string;

  /** Nạp lại danh sách. preferName: chọn giọng này nếu có (vd. giọng vừa clone). */
  fetchVoices: (preferName?: string) => Promise<void>;
  select: (voice: Voice) => void;
  selectByName: (name: string) => void;
  removeVoice: (voice: Voice) => Promise<void>;
}

export const useVoiceStore = create<VoiceState>((set, get) => ({
  voices: null,
  presets: [],
  selectedId: "",

  async fetchVoices(preferName) {
    const [voices, presets] = await Promise.all([getVoices(), getPresets()]);
    const { selectedId } = get();
    const pick = voices.find((v) => v.name === preferName)
      ?? [...voices, ...presets].find((v) => v.id === selectedId) ?? voices[0] ?? presets[0];
    set({ voices, presets, selectedId: pick?.id ?? "" });
  },

  select: (voice) => set({ selectedId: voice.id }),

  selectByName(name) {
    const voice = get().voices?.find((v) => v.name === name);
    if (voice) set({ selectedId: voice.id });
  },

  async removeVoice(voice) {
    await deleteVoice(voice.id);
    await get().fetchVoices();
  },
}));

export const selectVoice = (s: VoiceState): Voice | null =>
  s.voices?.find((v) => v.id === s.selectedId) ?? s.presets.find((v) => v.id === s.selectedId) ?? null;

persistFields(useVoiceStore, { selectedId: { key: KEYS.voice, raw: true, read: (v) => String(v ?? "") } });
