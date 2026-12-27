"use client";

import { type RefObject, useState } from "react";
import { useEditorStore } from "@/stores/editor-store";

/** Chèn thẻ (chỗ ngắt, âm thanh) vào đúng chỗ con trỏ trong ô soạn, và menu Âm thanh. */
export function useTextInsert(box: RefObject<HTMLTextAreaElement | null>) {
  const text = useEditorStore((s) => s.text);
  const setText = useEditorStore((s) => s.setText);
  const [soundsOpen, setSoundsOpen] = useState(false);

  const insert = (tag: string) => {
    const textarea = box.current;
    if (!textarea) return;
    const selectionStart = textarea.selectionStart;
    const selectionEnd = textarea.selectionEnd;

    setText(text.slice(0, selectionStart) + tag + text.slice(selectionEnd));
    setSoundsOpen(false);

    // Chờ React vẽ lại ô soạn rồi đặt con trỏ ngay sau thẻ vừa chèn.
    const cursor = selectionStart + tag.length;
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const clear = () => {
    setText("");
    box.current?.focus();
  };

  return { text, setText, insert, clear, soundsOpen, toggleSounds: () => setSoundsOpen(!soundsOpen) };
}
