"use client";

import { useEffect, useRef, useState } from "react";
import type { LibraryTab } from "@/stores/app-store";
import { selectVoice, useVoiceStore } from "@/stores/voice-store";
import { Icon } from "../ui";
import { VoiceBrowser } from "./VoiceBrowser";

interface VoicePickerProps {
  open: boolean;
  onClose: () => void;
  /** Mở trang Clone. */
  onAdd?: () => void;
}

// Hộp thoại chọn giọng ở trang Đọc văn bản. Mở ra ở tab của giọng đang chọn.
export function VoicePicker({ open, onClose, onAdd }: VoicePickerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const mine = useVoiceStore((s) => selectVoice(s)?.preset === false);
  const select = useVoiceStore((s) => s.select);
  const [tab, setTab] = useState<LibraryTab>("library");

  // Mỗi lần mở thì về tab của giọng đang chọn (đổi state ngay trong lúc render, không cần effect).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setTab(mine ? "mine" : "library");
  }

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} className="modal" onClose={onClose} aria-labelledby="picker-title"
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="modal-head">
        <h2 id="picker-title">Chọn giọng</h2>
        <button className="icon-btn" aria-label="Đóng" onClick={onClose}>
          {Icon.close}
        </button>
      </div>
      <VoiceBrowser tab={tab} setTab={setTab} active={open}
        onUse={(v) => { select(v); onClose(); }}
        onAdd={onAdd && (() => { onClose(); onAdd(); })} />
    </dialog>
  );
}
