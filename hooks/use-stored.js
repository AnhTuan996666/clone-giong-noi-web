"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { load, save } from "@/lib/client/storage";

/**
 * useState có lưu vào localStorage. Giá trị đã lưu được nạp sau khi trang hiện ra
 * (trang được dựng sẵn trên máy chủ, ở đó không có localStorage).
 * read(giá trị đã lưu) dùng để lọc hay sửa dữ liệu cũ trước khi dùng.
 */
export default function useStored(key, initial, { read = (v) => v, onLoad } = {}) {
  const [value, setValue] = useState(initial);
  const opts = useRef({ read, onLoad });

  useEffect(() => {
    const v = opts.current.read(load(key, initial));
    setValue(v);
    opts.current.onLoad?.(v);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = useCallback((next) => setValue((old) => {
    const v = typeof next === "function" ? next(old) : next;
    save(key, v);
    return v;
  }), [key]);

  return [value, set];
}
