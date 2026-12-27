"use client";

import { useRef, useState } from "react";
import type { HistoryItem } from "@/lib/types";
import { useAppStore } from "@/stores/app-store";
import { useEditorStore } from "@/stores/editor-store";
import { useHistoryStore } from "@/stores/history-store";
import { useSpeakActions } from "./use-speak-actions";

/** Mọi thứ trang Đọc văn bản cần: ô soạn, tab bên phải, hộp chọn giọng và các thao tác. */
export function useSpeakPage() {
  const textBox = useRef<HTMLTextAreaElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const tab = useAppStore((s) => s.speakTab);
  const setTab = useAppStore((s) => s.setSpeakTab);
  const historyCount = useHistoryStore((s) => s.history.length);
  const actions = useSpeakActions();

  /** Bấm Tạo: máy chủ nhận việc thì chuyển sang tab Lịch sử để xem tiến độ. */
  const generate = async () => {
    const accepted = await actions.generate();
    if (accepted) setTab("history");
  };

  /** Đưa văn bản của một bài cũ về ô soạn. */
  const restore = (item: HistoryItem) => {
    useEditorStore.getState().setText(item.text);
    textBox.current?.focus();
  };

  return {
    textBox,
    tab,
    setTab,
    historyCount,
    generate,
    restore,
    play: actions.play,
    remove: actions.remove,
    pickerOpen,
    openPicker: () => setPickerOpen(true),
    closePicker: () => setPickerOpen(false),
  };
}
