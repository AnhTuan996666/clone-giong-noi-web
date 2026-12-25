"use client";

import { useState } from "react";
import { Icon } from "../ui/icons";

// Hai cách đưa giọng mẫu vào: kéo thả / chọn file, hoặc thu âm.
export default function SampleSource({ maxMb, disabled, recorder, recordSeconds, onFile }) {
  const [dragging, setDragging] = useState(false);
  const blocked = disabled || recorder.recording;

  const drop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f && !blocked) onFile(f);
  };

  return (
    <div className="import">
      <label className={`drop ${dragging ? "over" : ""} ${blocked ? "off" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}>
        <span className="drop-icon">{Icon.inbox}</span>
        <b>Thêm hoặc kéo thả file</b>
        <small>MP3, WAV, M4A hoặc video MP4, tối đa {maxMb} MB</small>
        <input type="file" accept="audio/*,video/mp4,video/quicktime,.m4a" disabled={blocked}
          onChange={(e) => { const f = e.target.files[0]; e.target.value = ""; if (f) onFile(f); }} />
      </label>
      <div className="or"><span>hoặc</span></div>
      <button className={`rec-box ${recorder.recording ? "rec" : ""}`} disabled={disabled} onClick={recorder.toggle}>
        <span className="drop-icon">{Icon.mic}</span>
        <b>{recorder.recording ? `Dừng thu (${Math.floor(recorder.seconds)} giây)` : "Thu âm"}</b>
        <small>{recorder.recording ? "Đang thu, hãy nói liền mạch…" : `Tự dừng sau ${String(recordSeconds).replace(".", ",")} giây`}</small>
      </button>
    </div>
  );
}
