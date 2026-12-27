import type { CloneOptions, JobRef, Voice } from "@/lib/types";
import { apiFetch } from "./api-client";

// Giọng đã clone (của tôi) và giọng có sẵn của model.

/** Giọng đã clone. */
export async function getVoices(): Promise<Voice[]> {
  const list = await apiFetch<{ id: string; name: string }[]>("/api/voices");
  return list.map((v) => ({ ...v, preset: false }));
}

/** Giọng có sẵn. Không lấy được thì coi như không có, vẫn dùng được giọng của tôi. */
export const getPresets = () => apiFetch<Voice[]>("/api/presets").catch((): Voice[] => []);

/** Gửi đoạn mẫu lên để clone. */
export function cloneVoice(sample: Blob, { name, start, pace, denoise, consent }: CloneOptions) {
  const q = new URLSearchParams({
    name, start: String(start), pace: String(pace), denoise: denoise ? "1" : "0", consent: consent ? "1" : "0",
  });
  return apiFetch<JobRef>(`/api/voices?${q}`, { method: "POST", body: sample });
}

export const deleteVoice = (id: string) => apiFetch(`/api/voices/${id}`, { method: "DELETE" });

/** Nghe thử: { file } nếu đã có sẵn, hoặc { job } nếu máy cần đọc. */
export const createPreview = (voice: Voice) =>
  apiFetch<{ file?: string; job?: string }>("/api/preview", { method: "POST", json: { voice: voice.name, preset: voice.preset } });

export const getPreviewUrl = (file: string) => `/api/preview/${file}`;
