"use client";

import { useCallback, useState } from "react";
import useJobRunner from "@/hooks/use-job-runner";
import useVoices from "@/hooks/use-voices";
import ClonePage from "./clone/clone-page";
import JobStatus from "./job-status";
import SettingsPage from "./settings/settings-page";
import SpeakPage from "./speak/speak-page";
import { Icon } from "./ui/icons";
import VoiceBrowser from "./voices/voice-browser";

const NAV = [
  { group: "Tạo giọng nói" },
  { view: "speak", label: "Đọc văn bản", icon: Icon.navSpeak },
  { view: "library", label: "Thư viện giọng", icon: Icon.navLibrary },
  { group: "Công cụ" },
  { view: "clone", label: "Clone giọng", icon: Icon.mic },
  { view: "settings", label: "Cài đặt", icon: Icon.gear },
];

// Khung web: thanh bên và các màn hình Đọc văn bản, Thư viện giọng, Clone giọng, Cài đặt.
export default function AppShell() {
  const [view, setView] = useState("speak");
  const [libTab, setLibTab] = useState("library");
  const { job, notice, setNotice, run } = useJobRunner();
  const showError = useCallback((text) => setNotice({ error: true, text }), [setNotice]);
  const { voices, presets, selected, select, reload, remove } = useVoices({ onError: showError });

  const show = (next) => { setView(next); if (!job) setNotice(null); };
  const busy = !!job;

  if (!voices) return <p className="loading">Đang mở…</p>;

  const status = <JobStatus job={job} notice={notice} onDismiss={() => setNotice(null)} />;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="logo" aria-hidden="true">{Icon.logo}</span>Clone giọng</div>
        <nav className="nav" aria-label="Chức năng">
          {NAV.map((n) => n.group ? <p key={n.group} className="nav-label">{n.group}</p> : (
            <button key={n.view} aria-current={view === n.view ? "page" : undefined} onClick={() => show(n.view)}>
              {n.icon}{n.label}
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <button className="outline-accent wide" onClick={() => show("clone")}>+ Clone giọng mới</button>
          <p>Chạy hoàn toàn trên máy này. Giọng và file âm thanh không gửi đi đâu.</p>
        </div>
      </aside>
      <main>
        {/* Giữ các màn hình trong trang để không mất văn bản và tiếng đang phát khi chuyển qua lại. */}
        <div hidden={view !== "speak"}>
          <SpeakPage voices={voices} presets={presets} voice={selected} onSelect={select} onRemove={remove}
            onAdd={() => show("clone")} busy={busy} active={view === "speak"} status={view === "speak" && status} />
        </div>
        <div hidden={view !== "library"}>
          <div className="page-head"><h1>Thư viện giọng</h1></div>
          <div className="card library">
            <VoiceBrowser presets={presets} voices={voices} selected={selected} busy={busy}
              tab={libTab} setTab={setLibTab} active={view === "library"} onRemove={remove} onAdd={() => show("clone")}
              onUse={(v) => { select(v); show("speak"); }} />
          </div>
        </div>
        <div hidden={view !== "clone"}>
          <ClonePage busy={busy} run={run} active={view === "clone"} status={view === "clone" && status}
            count={voices.length} onAdded={reload}
            onUse={(name) => {
              const v = voices.find((x) => x.name === name);
              if (v) select(v);
              show("speak");
            }} />
        </div>
        <div hidden={view !== "settings"}>
          <SettingsPage active={view === "settings"} />
        </div>
      </main>
    </div>
  );
}
