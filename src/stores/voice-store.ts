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
  selectedVoiceId: string;

  /** Nạp lại danh sách. preferName: chọn giọng này nếu có (vd. giọng vừa clone). */
  fetchVoices: (preferName?: string) => Promise<void>;
  setSelectedVoice: (voice: Voice) => void;
  setSelectedVoiceByName: (name: string) => void;
  removeVoice: (voice: Voice) => Promise<void>;
}

export const useVoiceStore = create<VoiceState>((set, get) => ({
  voices: null,
  presets: [],
  selectedVoiceId: "",

  async fetchVoices(preferName) {
    const [voices, presets] = await Promise.all([getVoices(), getPresets()]);
    const { selectedVoiceId } = get();
    const pick = voices.find((v) => v.name === preferName)
      ?? [...voices, ...presets].find((v) => v.id === selectedVoiceId) ?? voices[0] ?? presets[0];
    set({ voices, presets, selectedVoiceId: pick?.id ?? "" });
  },

  setSelectedVoice: (voice) => set({ selectedVoiceId: voice.id }),

  setSelectedVoiceByName(name) {
    const voice = get().voices?.find((v) => v.name === name);
    if (voice) set({ selectedVoiceId: voice.id });
  },

  async removeVoice(voice) {
    await deleteVoice(voice.id);
    await get().fetchVoices();
  },
}));

export const selectCurrentVoice = (s: VoiceState): Voice | null =>
  s.voices?.find((v) => v.id === s.selectedVoiceId) ?? s.presets.find((v) => v.id === s.selectedVoiceId) ?? null;

persistFields(useVoiceStore, { selectedVoiceId: { key: KEYS.voice, raw: true, read: (v) => String(v ?? "") } });
