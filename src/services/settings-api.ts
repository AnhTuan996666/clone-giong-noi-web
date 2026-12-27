import type { OutputSettings } from "@/lib/types";
import { apiFetch } from "./api-client";

// Cài đặt lưu trên máy chủ: thư mục lưu audio.

export const getSettings = () => apiFetch<OutputSettings>("/api/settings");

export const updateOutputDir = (outputDir: string) => apiFetch<OutputSettings>("/api/settings", { method: "PUT", json: { outputDir } });

/** Mở hộp thoại chọn thư mục trên máy. path: null nếu bấm Huỷ. */
export const pickFolder = () => apiFetch<{ path: string | null }>("/api/settings/pick", { method: "POST" });

export const openFolder = () => apiFetch("/api/settings/open", { method: "POST" });
