"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client/api";
import { KEYS } from "@/lib/client/storage";
import useSpeakQueue from "@/hooks/use-speak-queue";
import useStored from "@/hooks/use-stored";
import Player from "../player/player";
import Notice from "../ui/notice";
import VoicePicker from "../voices/voice-picker";
import Editor from "./editor";
import HistoryPanel from "./history-panel";
import SettingsPanel, { DEFAULT_SETTINGS, readSettings } from "./settings-panel";

const HISTORY_MAX = 50;

// Trang Đọc văn bản: khung soạn, tab Cài đặt / Lịch sử và thanh phát phía dưới.
export default function SpeakPage({ voices, presets, voice, onSelect, onRemove, onAdd, busy, active, status }) {
  const [text, setText] = useStored(KEYS.text, "", { read: String });
  const [settings, setSettings] = useStored(KEYS.settings, DEFAULT_SETTINGS, { read: readSettings });
  const [current, setCurrent] = useState(null); // bản đang nạp trong thanh phát
  const [history, setHistory] = useStored(KEYS.history, [], {
    read: (h) => (Array.isArray(h) ? h : []),
    onLoad: (h) => { if (h[0]) setCurrent(h[0]); }, // nạp sẵn bài mới nhất, không tự phát
  });
  const [playing, setPlaying] = useState(false);
  const [tab, setTab] = useState("settings");
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState(null);
  const player = useRef();
  const box = useRef();

  const addHistory = useCallback((item) => setHistory((old) => [item, ...old].slice(0, HISTORY_MAX)), [setHistory]);
  const speakQueue = useSpeakQueue({ onDone: addHistory, onError: setError, onListened: setCurrent });
  const { queue, live, streamId } = speakQueue;

  useEffect(() => { if (!active) player.current?.pause(); }, [active]);

  const generate = async () => {
    setError(null);
    try {
      await speakQueue.enqueue({ text, voice: voice.name, preset: !!voice.preset, ...settings });
      setTab("history");
    } catch (e) { setError(e.message); }
  };

  const play = (r) => {
    if (!streamId && current?.file === r.file) return player.current?.toggle();
    speakQueue.stopFollow();
    setCurrent({ ...r, auto: true });
  };

  const remove = (r) => {
    if (current?.file === r.file) setCurrent(null);
    setHistory((old) => old.filter((x) => x.file !== r.file));
    api(`/api/audio/${r.file}`, { method: "DELETE" }).catch((e) => setError(e.message)); // xoá luôn file trên ổ
  };

  return (
    <>
      <div className="page-head">
        <h1>Đọc văn bản</h1>
        <div className="model-pill"><span>Model</span><b>VieNeu-TTS v3 Turbo</b><em>Chạy trên máy</em></div>
      </div>
      <div className="workspace with-player">
        <div className="main-col">
          <Editor ref={box} text={text} onChange={setText} onGenerate={generate}
            canGenerate={!!voice && !!text.trim()} generateLabel={queue.length ? "Thêm vào hàng chờ" : "Tạo giọng nói"} />
          <div className="toast-wrap">
            {status}
            {error && <div className="status"><Notice error onClose={() => setError(null)}>{error}</Notice></div>}
          </div>
        </div>

        <aside className="card panel" aria-label="Cài đặt và lịch sử">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === "settings"} onClick={() => setTab("settings")}>Cài đặt</button>
            <button role="tab" aria-selected={tab === "history"} onClick={() => setTab("history")}>
              Lịch sử {history.length > 0 && <span className="count-badge">{history.length}</span>}
            </button>
          </div>
          <SettingsPanel hidden={tab !== "settings"} voice={voice} presetCount={presets.length} settings={settings}
            onChange={setSettings} onPickVoice={() => setPicking(true)} />
          <HistoryPanel hidden={tab !== "history"} queue={queue} streamId={streamId} history={history}
            current={current} playing={playing} onListen={speakQueue.listen} onCancel={speakQueue.cancel}
            onPlay={play} onRemove={remove} onRestore={(r) => { setText(r.text); box.current?.focus(); }} />
        </aside>
      </div>
      <Player ref={player} item={live ?? current} onState={setPlaying} onStreamEnd={speakQueue.streamEnd} />

      <VoicePicker open={picking} onClose={() => setPicking(false)} presets={presets} voices={voices}
        selected={voice} onUse={onSelect} onRemove={onRemove} onAdd={onAdd} busy={busy} />
    </>
  );
}
