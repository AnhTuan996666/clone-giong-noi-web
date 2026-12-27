"use client";

import { createContext, type ReactNode, type RefObject, useContext, useRef } from "react";
import type { PlayerHandle } from "@/lib/types";

const PlayerContext = createContext<RefObject<PlayerHandle | null> | null>(null);

/** Cho các trang điều khiển thanh phát chung (thanh phát nằm trong khung web, không mất khi đổi trang). */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const ref = useRef<PlayerHandle>(null);
  return <PlayerContext.Provider value={ref}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): RefObject<PlayerHandle | null> {
  const ref = useContext(PlayerContext);
  if (!ref) throw new Error("usePlayer phải nằm trong PlayerProvider");
  return ref;
}
