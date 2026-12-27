"use client";

import { type RefObject, useState } from "react";
import { Icon } from "@/components/ui";
import { useEditorStore } from "@/stores/editor-store";
import { useQueueStore } from "@/stores/queue-store";
import { selectVoice, useVoiceStore } from "@/stores/voice-store";

const SOUNDS = ["[cười]", "[thở dài]", "[hắng giọng]"];

interface EditorProps {
  /** Ô soạn, để trang đưa con trỏ về khi khôi phục văn bản. */
  box: RefObject<HTMLTextAreaElement | null>;
  onGenerate: () => void;
}

// Khung soạn văn bản: chèn chỗ ngắt, âm thanh, đếm ký tự và nút Tạo.
export function Editor({ box, onGenerate }: EditorProps) {
  const text = useEditorStore((s) => s.text);
  const setText = useEditorStore((s) => s.setText);
  const hasVoice = useVoiceStore((s) => selectVoice(s) != null);
  const queued = useQueueStore((s) => s.queue.length > 0);
  const [sounds, setSounds] = useState(false);
  const canGenerate = hasVoice && !!text.trim();

  const insert = (tag: string) => {
    const el = box.current;
    if (!el) return;
    const [a, b] = [el.selectionStart, el.selectionEnd];
    setText(text.slice(0, a) + tag + text.slice(b));
    setSounds(false);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + tag.length, a + tag.length); });
  };

  return (
    <div className="card editor">
      <textarea id="text" ref={box} aria-label="Văn bản cần đọc" value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Nhập hoặc dán văn bản vào đây để tạo giọng đọc tự nhiên bằng giọng đã clone hoặc giọng có sẵn…" />
      <div className="editor-bar">
        <button className="chip" onClick={() => insert("<#0.5#>")} title="Chèn chỗ nghỉ 0,5 giây, sửa số để nghỉ lâu hơn">
          <code>&lt;#&gt;</code> Ngắt
        </button>
        <div className="pop-wrap">
          <button className="chip" aria-expanded={sounds} onClick={() => setSounds(!sounds)}><code>( )</code> Âm thanh</button>
          {sounds && (
            <div className="pop" role="menu">
              {SOUNDS.map((t) => <button key={t} role="menuitem" onClick={() => insert(t)}>{t}</button>)}
              <p className="hint">Tính năng thử nghiệm</p>
            </div>
          )}
        </div>
        <span className="count">{text.length.toLocaleString("vi-VN")} ký tự</span>
        <button className="icon-btn" aria-label="Xoá hết văn bản" title="Xoá hết văn bản" disabled={!text}
          onClick={() => { setText(""); box.current?.focus(); }}>
          {Icon.eraser}
        </button>
      </div>
      <div className="editor-foot">
        <span className="lang">{Icon.globe}Tiếng Việt</span>
        <button className="generate" disabled={!canGenerate} onClick={onGenerate}>
          {Icon.sparkle}{queued ? "Thêm vào hàng chờ" : "Tạo giọng nói"}
        </button>
      </div>
    </div>
  );
}
