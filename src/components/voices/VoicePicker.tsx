"use client";

import { useVoicePicker } from "@/hooks/use-voice-picker";
import { Icon } from "../ui";
import { VoiceBrowser } from "./VoiceBrowser";

interface VoicePickerProps {
  open: boolean;
  onClose: () => void;
  /** Mở trang Clone. */
  onAdd?: () => void;
}

// Hộp thoại chọn giọng ở trang Đọc văn bản.
export function VoicePicker({ open, onClose, onAdd }: VoicePickerProps) {
  const { dialogRef, tab, setTab, setSelectedVoice } = useVoicePicker(open);

  return (
    <dialog ref={dialogRef} className="modal" onClose={onClose} aria-labelledby="picker-title"
      onClick={(e) => { if (e.target === dialogRef.current) onClose(); }}>
      <div className="modal-head">
        <h2 id="picker-title">Chọn giọng</h2>
        <button className="icon-btn" aria-label="Đóng" onClick={onClose}>
          {Icon.close}
        </button>
      </div>
      <VoiceBrowser tab={tab} setTab={setTab} active={open}
        onUse={(voice) => { setSelectedVoice(voice); onClose(); }}
        onAdd={onAdd && (() => { onClose(); onAdd(); })} />
    </dialog>
  );
}
