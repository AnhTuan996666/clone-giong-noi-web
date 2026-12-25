"use client";

import { forwardRef, useState } from "react";
import { Icon } from "../ui/icons";

const SOUNDS = ["[cười]", "[thở dài]", "[hắng giọng]"];

// Khung soạn văn bản: chèn chỗ ngắt, âm thanh, đếm ký tự và nút Tạo.
const Editor = forwardRef(function Editor({ text, onChange, onGenerate, canGenerate, generateLabel }, box) {
  const [sounds, setSounds] = useState(false);

  const insert = (tag) => {
    const el = box.current;
    const [a, b] = [el.selectionStart, el.selectionEnd];
    onChange(text.slice(0, a) + tag + text.slice(b));
    setSounds(false);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + tag.length, a + tag.length); });
  };

  return (
    <div className="card editor">
      <textarea id="text" ref={box} aria-label="Văn bản cần đọc" value={text}
        onChange={(e) => onChange(e.target.value)}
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
          onClick={() => { onChange(""); box.current.focus(); }}>
          {Icon.eraser}
        </button>
      </div>
      <div className="editor-foot">
        <span className="lang">{Icon.globe}Tiếng Việt</span>
        <button className="generate" disabled={!canGenerate} onClick={onGenerate}>
          {Icon.sparkle}{generateLabel}
        </button>
      </div>
    </div>
  );
});

export default Editor;
