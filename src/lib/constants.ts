// Hằng số dùng chung, một chỗ duy nhất.

export const APP_NAME = "Clone giọng";
export const MODEL_NAME = "VieNeu-TTS v3 Turbo";

export const ROUTES = {
  SPEAK: "/",
  LIBRARY: "/library",
  CLONE: "/clone",
  SETTINGS: "/settings",
} as const;

/** Giới hạn ở trang Clone. Máy chủ kiểm tra lại cùng các giới hạn này. */
export const CLONE_LIMITS = {
  sampleSeconds: 8, // độ dài đoạn mẫu model dùng
  minSeconds: 3,
  maxMb: 50,
  trialMax: 300,
  nameMax: 60,
  fastPace: 1.3, // nhịp khi bật "Đọc nhanh hơn"
  pace: { min: 1, max: 1.6, default: 1 },
} as const;

export const SPEAK_LIMITS = {
  speed: { min: 0.5, max: 2, default: 1 },
  pitch: { min: -12, max: 12, default: 0 },
  volume: { min: 0, max: 2, default: 1 },
  pause: { min: 0, max: 1.5, default: 0.15 },
} as const;

export const HISTORY_MAX = 50;
export const JOB_POLL_MS = 700;
