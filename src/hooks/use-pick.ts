import type { StoreApi, UseBoundStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { pick } from "@/lib/utils";

/**
 * Lấy một số trường của store, chỉ render lại khi các trường đó đổi.
 * const { queue, cancelItem } = usePick(useQueueStore, "queue", "cancelItem");
 */
export function usePick<S extends object, K extends keyof S>(store: UseBoundStore<StoreApi<S>>, ...keys: K[]): Pick<S, K> {
  return store(useShallow((s: S) => pick(s, keys)));
}
