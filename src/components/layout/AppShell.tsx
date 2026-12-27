"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";
import { ROUTES } from "@/lib/constants";
import { useQueueSync } from "@/hooks/use-queue-sync";
import { useAppStore } from "@/stores/app-store";
import { hydrateStores } from "@/stores/persist";
import { useVoiceStore } from "@/stores/voice-store";
import { PlayerBar, PlayerProvider, usePlayer } from "../player";
import { Sidebar } from "./Sidebar";

// Khung web chung mọi trang: thanh bên, nội dung trang, và thanh phát của trang Đọc văn bản.
// Thanh phát và hàng chờ nằm ở đây để chuyển trang không làm mất bài đang phát, đang tạo.
export function AppShell({ children }: { children: ReactNode }) {
  const ready = useVoiceStore((s) => s.voices != null);

  useEffect(() => {
    hydrateStores(); // nạp dữ liệu đã lưu trong trình duyệt trước khi chọn giọng
    useVoiceStore.getState().fetchVoices().catch((e: Error) => {
      useVoiceStore.setState({ voices: [] });
      useAppStore.getState().fail(e.message);
    });
  }, []);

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

// Chỉ hiện ở trang Đọc văn bản nhưng luôn được giữ lại. Rời trang thì tạm dừng.
function SpeakPlayer() {
  const pathname = usePathname();
  const player = usePlayer();
  const shown = pathname === ROUTES.SPEAK;
  const lastPath = useRef(pathname);
  useQueueSync();

  useEffect(() => {
    if (lastPath.current !== pathname) useAppStore.getState().leaveView(); // đổi trang: ẩn thông báo cũ
    lastPath.current = pathname;
    if (!shown) player.current?.pause();
  }, [pathname, shown, player]);

  return <div style={{ display: shown ? "contents" : "none" }}><PlayerBar /></div>;
}
