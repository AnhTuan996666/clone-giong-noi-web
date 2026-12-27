"use client";

import { useEffect, useRef, useState } from "react";
import type { LibraryTab } from "@/stores/app-store";
import { selectCurrentVoice, useVoiceStore } from "@/stores/voice-store";

/**
 * Hộp thoại chọn giọng: mở/đóng thẻ <dialog> theo `open`,
 * và mỗi lần mở thì về tab của giọng đang chọn (Thư viện hoặc Giọng của tôi).
 */
export function useVoicePicker(open: boolean) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const selectedIsMine = useVoiceStore((s) => selectCurrentVoice(s)?.preset === false);
  const setSelectedVoice = useVoiceStore((s) => s.setSelectedVoice);
  const [tab, setTab] = useState<LibraryTab>("library");

  // Vừa mở: chọn tab. Đổi state ngay trong lúc render (cách React khuyên), không cần effect.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setTab(selectedIsMine ? "mine" : "library");
  }

  // Thẻ <dialog> chỉ mở/đóng được bằng lệnh showModal()/close().
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return { dialogRef, tab, setTab, setSelectedVoice };
}
