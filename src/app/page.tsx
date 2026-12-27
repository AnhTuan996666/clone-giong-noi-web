"use client";

import { useRouter } from "next/navigation";
import { MODEL_NAME, ROUTES } from "@/lib/constants";
import { TaskStatus } from "@/components";
import { VoicePicker } from "@/components/voices";
import { useSpeakPage } from "@/hooks/use-speak-page";
import { Editor, HistoryPanel, SettingsPanel } from "./_components";

// Trang Đọc văn bản: khung soạn, tab Cài đặt / Lịch sử. Thanh phát nằm trong khung web (AppShell).
export default function SpeakPage() {
  const router = useRouter();
  const page = useSpeakPage();

  return (
    <>
      <div className="page-head">
        <h1>Đọc văn bản</h1>
        <div className="model-pill"><span>Model</span><b>{MODEL_NAME}</b><em>Chạy trên máy</em></div>
      </div>
      <div className="workspace with-player">
        <div className="main-col">
          <Editor box={page.textBox} onGenerate={page.generate} />
          <div className="toast-wrap"><TaskStatus /></div>
        </div>

        <aside className="card panel" aria-label="Cài đặt và lịch sử">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={page.tab === "settings"} onClick={() => page.setTab("settings")}>Cài đặt</button>
            <button role="tab" aria-selected={page.tab === "history"} onClick={() => page.setTab("history")}>
              Lịch sử {page.historyCount > 0 && <span className="count-badge">{page.historyCount}</span>}
            </button>
          </div>
          <SettingsPanel hidden={page.tab !== "settings"} onPickVoice={page.openPicker} />
          <HistoryPanel hidden={page.tab !== "history"} onPlay={page.play} onRemove={page.remove} onRestore={page.restore} />
        </aside>
      </div>

      <VoicePicker open={page.pickerOpen} onClose={page.closePicker} onAdd={() => router.push(ROUTES.CLONE)} />
    </>
  );
}
