"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "../ui/icons";
import VoiceBrowser from "./voice-browser";

// Hộp thoại chọn giọng ở trang Đọc văn bản.
export default function VoicePicker({ open, onClose, ...props }) {
  const ref = useRef();
  const [tab, setTab] = useState(props.selected && !props.selected.preset ? "mine" : "library");
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) {
      setTab(props.selected && !props.selected.preset ? "mine" : "library");
      d.showModal();
    } else if (!open && d.open) d.close();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <dialog ref={ref} className="modal" onClose={onClose} aria-labelledby="picker-title"
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="modal-head">
        <h2 id="picker-title">Chọn giọng</h2>
        <button className="icon-btn" aria-label="Đóng" onClick={onClose}>
          {Icon.close}
        </button>
      </div>
      <VoiceBrowser {...props} tab={tab} setTab={setTab} active={open}
        onUse={(v) => { props.onUse(v); onClose(); }}
        onAdd={props.onAdd && (() => { onClose(); props.onAdd(); })} />
    </dialog>
  );
}
