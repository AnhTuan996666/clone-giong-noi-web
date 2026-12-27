"use client";

import type { ReactNode } from "react";
import { useAppStart } from "@/hooks/use-app-start";
import { useQueueSync } from "@/hooks/use-queue-sync";
import { useSpeakPlayerVisibility } from "@/hooks/use-speak-player-visibility";
import { PlayerBar, PlayerProvider } from "../player";
import { Sidebar } from "./Sidebar";

// Khung web chung mọi trang: thanh bên, nội dung trang, và thanh phát của trang Đọc văn bản.
// Thanh phát và hàng chờ nằm ở đây để chuyển trang không làm mất bài đang phát, đang tạo.
export function AppShell({ children }: { children: ReactNode }) {
  const ready = useAppStart();
  if (!ready) return <p className="loading">Đang mở…</p>;

  return (
    <PlayerProvider>
      <div className="shell">
        <Sidebar />
        <main>
          {children}
          <SpeakPlayer />
        </main>
      </div>
    </PlayerProvider>
  );
}

function SpeakPlayer() {
  const shown = useSpeakPlayerVisibility();
  useQueueSync();
  return <div style={{ display: shown ? "contents" : "none" }}><PlayerBar /></div>;
}
