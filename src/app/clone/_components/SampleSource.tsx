"use client";

import { Icon } from "@/components/ui";
import { useFileDrop } from "@/hooks/use-file-drop";
import type { Recorder } from "@/hooks/use-recorder";

interface SampleSourceProps {
  maxMb: number;
  disabled: boolean;
  recorder: Recorder;
  recordSeconds: number;
  onFile: (file: File) => void;
}

// Hai cách đưa giọng mẫu vào: kéo thả / chọn file, hoặc thu âm.
export function SampleSource({ maxMb, disabled, recorder, recordSeconds, onFile }: SampleSourceProps) {
  const blocked = disabled || recorder.recording;
  const { dragging, dropProps } = useFileDrop(onFile, blocked);

  return (
    <div className="import">
      <label className={`drop ${dragging ? "over" : ""} ${blocked ? "off" : ""}`} {...dropProps}>
        <span className="drop-icon">{Icon.inbox}</span>
        <b>Thêm hoặc kéo thả file</b>
        <small>MP3, WAV, M4A hoặc video MP4, tối đa {maxMb} MB</small>
        <input type="file" accept="audio/*,video/mp4,video/quicktime,.m4a" disabled={blocked}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) onFile(f);
          }} />
      </label>
      <div className="or"><span>hoặc</span></div>
      <button className={`rec-box ${recorder.recording ? "rec" : ""}`} disabled={disabled} onClick={recorder.toggle}>
        <span className="drop-icon">{Icon.mic}</span>
        <b>{recorder.recording ? `Dừng thu (${Math.floor(recorder.seconds ?? 0)} giây)` : "Thu âm"}</b>
        <small>{recorder.recording ? "Đang thu, hãy nói liền mạch…" : `Tự dừng sau ${String(recordSeconds).replace(".", ",")} giây`}</small>
      </button>
    </div>
  );
}
