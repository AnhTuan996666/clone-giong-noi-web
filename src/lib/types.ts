import type { ReactNode } from "react";

// Kiểu dữ liệu dùng chung giữa giao diện và API.

/** Giọng: đã clone (preset = false) hoặc có sẵn trong model (preset = true, id dạng "mau:<tên>"). */
export interface Voice {
  id: string;
  name: string;
  preset: boolean;
  gender?: string;
  region?: string;
  style?: string;
  featured?: number | null;
}

export interface SpeakSettings {
  speed: number;
  pitch: number;
  volume: number;
}

export interface SpeakRequest extends SpeakSettings {
  text: string;
  voice: string;
  preset: boolean;
}

/** Một bản đã đọc trong Lịch sử. file: tên file MP3 không có đuôi. */
export interface HistoryItem extends SpeakSettings {
  text: string;
  voice: string;
  file: string;
  at: number;
  /** Tự phát khi nạp vào thanh phát. */
  auto?: boolean;
}

/** Bài trong hàng chờ đọc. id: mã việc trên máy chủ. step/total: số đoạn đã đọc / tổng. */
export interface QueueItem extends SpeakRequest {
  id: string;
  at: number;
  step?: number;
  total?: number;
}

export type JobStatus = "running" | "done" | "error" | "cancelled";
export type JobCommand = "clone" | "speak" | "preview";

/** Việc nền trên máy chủ, như GET /api/jobs/:id trả về. */
export interface Job {
  id: string;
  cmd: JobCommand;
  status: JobStatus;
  step?: number;
  total?: number;
  /** Lần đầu tải model: số MB đã tải. */
  mb?: number;
  message?: string;
  /** speak, preview: tên file kết quả. */
  file?: string;
  /** clone: tên giọng vừa tạo. */
  voice?: string;
}

export interface JobRef {
  job: string;
}

export interface OutputSettings {
  outputDir: string;
  defaultOutputDir: string;
  /** Dung lượng còn trống (byte) của ổ chứa thư mục, null nếu không đọc được. */
  free: number | null;
}

export interface CloneOptions {
  name: string;
  start: number;
  pace: number;
  denoise: boolean;
  consent: boolean;
}

/** Bài đang phát trực tiếp trên thanh phát. ready: số đoạn đã có. */
export interface LiveStream {
  stream: string;
  voice: string;
  text: string;
  ready: number;
  total: number;
  done: boolean;
}

export interface Notice {
  text: string;
  error: boolean;
}

/** Điều khiển thanh phát từ ngoài (vd. bấm Phát trong Lịch sử). */
export interface PlayerHandle {
  play: () => void;
  pause: () => void;
  toggle: () => void;
}

/** Những gì thanh phát trực tiếp cần hiện. */
export interface LiveView {
  /** buffering: đang chờ đủ phần đệm; playing: đang phát. */
  phase: "buffering" | "playing";
  /** Giây đã phát. */
  time: number;
  /** Số giây âm thanh còn phải tạo trước khi phát; null khi chưa có đoạn nào. */
  wait: number | null;
  paused: boolean;
}

/** Một dòng trong thanh bên: tiêu đề nhóm, hoặc liên kết tới một trang. */
export type NavItem = { group: string } | { href: string; label: string; icon: ReactNode };
