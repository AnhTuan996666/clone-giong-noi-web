// Hàm nhỏ dùng chung ở phía giao diện.

/** Câu báo lỗi đọc được từ một lỗi bất kỳ. */
export const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** Bỏ phần tử có item[key] === value. */
export const removeBy = <T, K extends keyof T>(list: T[], key: K, value: T[K]): T[] =>
  list.filter((x) => x[key] !== value);

/** Sửa phần tử có item[key] === value. */
export const patchBy = <T, K extends keyof T>(list: T[], key: K, value: T[K], patch: Partial<T>): T[] =>
  list.map((x) => (x[key] === value ? { ...x, ...patch } : x));

/** Lấy một số trường của đối tượng. */
export const pick = <T extends object, K extends keyof T>(obj: T, keys: readonly K[]): Pick<T, K> =>
  Object.fromEntries(keys.map((k) => [k, obj[k]])) as Pick<T, K>;

/** Kiểm tra dữ liệu đã lưu: là đối tượng và các trường này là chuỗi. */
export const hasStrings = <T>(...keys: (keyof T & string)[]) => (x: unknown): x is T =>
  typeof x === "object" && x != null && keys.every((k) => typeof (x as Record<string, unknown>)[k] === "string");

/** Đọc mảng đã lưu, chỉ giữ phần tử hợp lệ. */
export const arrayOf = <T>(valid: (x: unknown) => x is T) => (saved: unknown): T[] =>
  (Array.isArray(saved) ? saved.filter(valid) : []);
