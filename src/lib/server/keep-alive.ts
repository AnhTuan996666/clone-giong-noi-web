/** Giữ một giá trị qua các lần `next dev` nạp lại code (vd. tiến trình Python, việc đang chạy). */
export function keepAlive<T>(key: string, create: () => T): T {
  const store = globalThis as unknown as Record<string, T | undefined>;
  return (store[`__cloneGiong_${key}`] ??= create());
}
