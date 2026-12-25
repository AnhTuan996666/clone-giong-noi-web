/** 75 → "01:15". */
export const clock = (s) =>
  Number.isFinite(s) ? `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "--:--";

/** 75 → "1:15". */
export const shortClock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export const hour = (at) => new Date(at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

/** Nhóm theo ngày: Hôm nay, Hôm qua, rồi ngày cụ thể. */
export function dayLabel(at) {
  const d = new Date(at), today = new Date();
  const days = Math.round((new Date(today.toDateString()) - new Date(d.toDateString())) / 864e5);
  if (days === 0) return "Hôm nay";
  if (days === 1) return "Hôm qua";
  return d.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Bỏ dấu, chữ thường: để tìm "giong nam" ra "Giọng Nam". */
export const plain = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
