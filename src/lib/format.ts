const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");

/** 75 → "01:15". */
export const clock = (s: number): string => (Number.isFinite(s) ? `${pad(s / 60)}:${pad(s % 60)}` : "--:--");

/** 75 → "1:15". */
export const shortClock = (s: number): string => `${Math.floor(s / 60)}:${pad(s % 60)}`;

export const hour = (at: number): string => new Date(at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

/** Nhóm theo ngày: Hôm nay, Hôm qua, rồi ngày cụ thể. */
export function dayLabel(at: number): string {
  const d = new Date(at);
  const startOf = (x: Date) => new Date(x.toDateString()).getTime();
  const days = Math.round((startOf(new Date()) - startOf(d)) / 864e5);
  if (days === 0) return "Hôm nay";
  if (days === 1) return "Hôm qua";
  return d.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Bỏ dấu, chữ thường: để tìm "giong nam" ra "Giọng Nam". */
export const plain = (s: string): string => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();

/** 1_500_000_000 → "1.5 GB", 300_000_000 → "300 MB". */
export const fileSize = (bytes: number): string => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.round(bytes / 1e6)} MB`);
