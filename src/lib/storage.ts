// Dữ liệu lưu trong trình duyệt (localStorage), để F5 không mất.
export const KEYS = {
  history: "clone-giong:lich-su", // các bản đã đọc
  settings: "clone-giong:cai-dat", // tốc độ, cao độ, âm lượng
  text: "clone-giong:van-ban", // văn bản đang soạn
  queue: "clone-giong:dang-tao", // các bài đang tạo hoặc đang chờ
  voice: "clone-giong:giong-chon", // giọng đang chọn
} as const;

export type StorageKey = (typeof KEYS)[keyof typeof KEYS];

/** Đọc giá trị JSON đã lưu. Không có, hỏng, hay trình duyệt chặn thì trả fallback. */
export function load<T>(key: StorageKey, fallback: T): unknown {
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return fallback;
  }
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    // Bản cũ lưu văn bản dạng chuỗi thô, không phải JSON.
    return typeof fallback === "string" ? raw : fallback;
  }
}

/** Bộ nhớ trình duyệt đầy thì vẫn dùng được, chỉ không lưu. */
export function save(key: StorageKey, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* bỏ qua */ }
}

export function loadRaw(key: StorageKey, fallback: string): string {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveRaw(key: StorageKey, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch { /* bỏ qua */ }
}
