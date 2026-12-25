// Dữ liệu lưu trong trình duyệt (localStorage), để F5 không mất.
export const KEYS = {
  history: "clone-giong:lich-su", // các bản đã đọc
  settings: "clone-giong:cai-dat", // tốc độ, cao độ, âm lượng
  text: "clone-giong:van-ban", // văn bản đang soạn
  queue: "clone-giong:dang-tao", // các bài đang tạo hoặc đang chờ
  voice: "clone-giong:giong-chon", // giọng đang chọn
};

export function load(key, fallback) {
  let raw;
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
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* bỏ qua */ }
}
