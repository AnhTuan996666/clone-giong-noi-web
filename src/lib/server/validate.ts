// Kiểm tra tham số từ trình duyệt trước khi ghép vào đường dẫn file.
export const isOutputName = (s: string) => /^\d{8}-\d{6}-\d{6}$/.test(s); // 20261226-015217-595798
export const isHexId = (s: string) => /^[0-9a-f]{16}$/.test(s); // mã giọng, mã bản nghe thử
export const isJobId = (s: string) => /^[0-9a-f-]{36}$/.test(s);

/** Ép số về trong khoảng cho phép, không hợp lệ thì dùng mặc định. */
export const clamp = (v: unknown, min: number, max: number, fallback: number): number => {
  const n = Number(v);
  return v != null && v !== "" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
