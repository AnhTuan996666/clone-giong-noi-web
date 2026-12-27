"use client";

import { useEffect } from "react";
import { useAppStore } from "@/stores/app-store";
import { hydrateStores } from "@/stores/persist";
import { useVoiceStore } from "@/stores/voice-store";

/** Lúc mở web: nạp dữ liệu đã lưu trong trình duyệt, rồi tải danh sách giọng. Trả true khi sẵn sàng. */
export function useAppStart(): boolean {
  const ready = useVoiceStore((s) => s.voices != null);

  useEffect(() => {
    hydrateStores(); // phải nạp trước, để biết giọng đang chọn lần trước
    useVoiceStore.getState().fetchVoices().catch((error) => {
      useVoiceStore.setState({ voices: [] });
      useAppStore.getState().showError(error);
    });
  }, []);

  return ready;
}
