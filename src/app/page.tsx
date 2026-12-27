"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { HistoryItem } from "@/lib/types";
import { MODEL_NAME, ROUTES } from "@/lib/constants";
import { TaskStatus } from "@/components";
import { VoicePicker } from "@/components/voices";
import { useSpeakActions } from "@/hooks/use-speak-actions";
import { useAppStore } from "@/stores/app-store";
import { useEditorStore } from "@/stores/editor-store";
import { useHistoryStore } from "@/stores/history-store";
import { Editor, HistoryPanel, SettingsPanel } from "./_components";

// Trang Đọc văn bản: khung soạn, tab Cài đặt / Lịch sử. Thanh phát nằm trong khung web (AppShell).
export default function SpeakPage() {
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const tab = useAppStore((s) => s.speakTab);
  const setTab = useAppStore((s) => s.setSpeakTab);
  const historyCount = useHistoryStore((s) => s.history.length);
  const actions = useSpeakActions();

  const generate = async () => { if (await actions.generate()) setTab("history"); };
  const restore = (item: HistoryItem) => {
    useEditorStore.getState().setText(item.text);
    box.current?.focus();
  };

  return (
    <>
      <div className="page-head">
        <h1>Đọc văn bản</h1>
        <div className="model-pill"><span>Model</span><b>{MODEL_NAME}</b><em>Chạy trên máy</em></div>
      </div>
      <div className="workspace with-player">
        <div className="main-col">
          <Editor box={box} onGenerate={generate} />
          <div className="toast-wrap"><TaskStatus /></div>
        </div>

        <aside className="card panel" aria-label="Cài đặt và lịch sử">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === "settings"} onClick={() => setTab("settings")}>Cài đặt</button>
            <button role="tab" aria-selected={tab === "history"} onClick={() => setTab("history")}>
              Lịch sử {historyCount > 0 && <span className="count-badge">{historyCount}</span>}
            </button>
          </div>
          <SettingsPanel hidden={tab !== "settings"} onPickVoice={() => setPicking(true)} />
          <HistoryPanel hidden={tab !== "history"} onPlay={actions.play} onRemove={actions.remove} onRestore={restore} />
        </aside>
      </div>

      <VoicePicker open={picking} onClose={() => setPicking(false)} onAdd={() => router.push(ROUTES.CLONE)} />
    </>
  );
}
