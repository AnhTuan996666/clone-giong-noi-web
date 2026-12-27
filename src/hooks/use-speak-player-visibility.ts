"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ROUTES } from "@/lib/constants";
import { usePlayer } from "@/components/player";
import { useAppStore } from "@/stores/app-store";

/**
 * Thanh phát chỉ hiện ở trang Đọc văn bản nhưng luôn được giữ lại (không mất bài đang phát).
 * Đổi trang: ẩn thông báo cũ; rời trang Đọc văn bản: tạm dừng. Trả true khi cần hiện.
 */
export function useSpeakPlayerVisibility(): boolean {
  const pathname = usePathname();
  const player = usePlayer();
  const shown = pathname === ROUTES.SPEAK;
  const lastPath = useRef(pathname);

  useEffect(() => {
    // So với trang trước, để lần mở web đầu tiên không xoá mất thông báo lỗi.
    if (lastPath.current !== pathname) useAppStore.getState().clearNoticeOnLeave();
    lastPath.current = pathname;
    if (!shown) player.current?.pause();
  }, [pathname, shown, player]);

  return shown;
}
