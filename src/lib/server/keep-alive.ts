/**
 * Tạo một giá trị một lần rồi dùng lại mãi, kể cả khi `npm run dev` nạp lại code.
 *
 * Vì sao cần: lúc dev, mỗi lần sửa code Next.js chạy lại file, biến bình thường bị tạo mới
 * (vd. bật thêm một tiến trình Python nữa, mất danh sách việc đang chạy).
 * Cất giá trị vào globalThis thì nó vẫn còn sau khi nạp lại.
 */
export function keepAlive<T>(name: string, create: () => T): T {
  const globalStore = globalThis as unknown as Record<string, T | undefined>;
  const key = `__cloneGiong_${name}`;

  if (globalStore[key] === undefined) {
    globalStore[key] = create();
  }
  return globalStore[key];
}
