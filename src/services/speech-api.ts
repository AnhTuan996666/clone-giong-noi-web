import type { JobRef, SpeakRequest } from "@/lib/types";
import { apiFetch, apiFetchBinary } from "./api-client";

// Đọc văn bản và các file MP3 đã tạo.

/** trial: bản đọc thử ở trang Clone, bị xoá cùng giọng. */
export const speak = (request: SpeakRequest | { text: string; voice: string; trial: true }) =>
  apiFetch<JobRef>("/api/speak", { method: "POST", json: request });

/** Xoá bản đọc, cả file trên ổ. */
export const deleteAudio = (file: string) => apiFetch(`/api/audio/${file}`, { method: "DELETE" });

export const audioUrl = (file: string, download = false) => `/api/audio/${file}.mp3${download ? "?tai" : ""}`;

/** Đoạn thứ n đã đọc xong của một việc đang chạy, để phát trực tiếp. null nếu chưa có. */
export const getPart = (job: string, n: number) => apiFetchBinary(`/api/jobs/${job}/parts/${n}`);
