import type { StoreApi, UseBoundStore } from "zustand";
import { load, loadRaw, save, saveRaw, type StorageKey } from "@/lib/storage";

// Lưu một số trường của store vào localStorage để F5 không mất.
// Trang được dựng sẵn trên máy chủ (không có localStorage), nên dữ liệu đã lưu chỉ được nạp
// khi gọi hydrateStores() sau lần hiện trang đầu tiên. Giữ nguyên định dạng các khoá đã lưu từ bản trước.

interface Field<V> {
  key: StorageKey;
  /** Lọc hay sửa dữ liệu cũ trước khi dùng. */
  read?: (saved: unknown) => V;
  /** Lưu chuỗi thô, không qua JSON. */
  raw?: boolean;
}

type Fields<S> = { [K in keyof S]?: Field<S[K]> };

interface Binding {
  hydrate: () => void;
}

const bindings: Binding[] = [];
let hydrated = false;

export function persistFields<S extends object>(store: UseBoundStore<StoreApi<S>>, fields: Fields<S>, onHydrate?: (state: S) => void) {
  const entries = Object.entries(fields) as [keyof S & string, Field<unknown>][];
  bindings.push({
    hydrate() {
      const initial = store.getState();
      const patch: Partial<S> = {};
      for (const [name, { key, read = (v: unknown) => v, raw }] of entries) {
        const fallback = initial[name];
        const saved = raw ? loadRaw(key, String(fallback ?? "")) : load(key, fallback);
        patch[name] = read(saved) as S[typeof name];
      }
      store.setState(patch);
      onHydrate?.(store.getState());
      store.subscribe((state, prev) => {
        for (const [name, { key, raw }] of entries) {
          if (state[name] === prev[name]) continue;
          if (raw) saveRaw(key, String(state[name] ?? ""));
          else save(key, state[name]);
        }
      });
    },
  });
}

/** Nạp dữ liệu đã lưu vào mọi store. Gọi một lần, sau khi trang đã hiện. */
export function hydrateStores() {
  if (hydrated) return;
  hydrated = true;
  bindings.forEach((b) => b.hydrate());
}
