"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { Icon } from "../ui/icons";

const gb = (b) => (b == null ? null : b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.round(b / 1e6)} MB`);
const putJson = (url, body) =>
  api(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

// Trang Cài đặt: chọn thư mục lưu audio. Bản đọc mới được lưu thẳng vào thư mục đã chọn.
export default function SettingsPage({ active }) {
  const [saved, setSaved] = useState(null); // { outputDir, defaultOutputDir, free }
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(null); // "pick" | "save"
  const [message, setMessage] = useState(null); // { text, error }

  const load = (s) => { setSaved(s); setDraft(s.outputDir); };
  useEffect(() => {
    if (active) api("/api/settings").then(load, (e) => setMessage({ error: true, text: e.message }));
  }, [active]);

  const pick = async () => {
    setBusy("pick");
    setMessage(null);
    try {
      const { path } = await api("/api/settings/pick", { method: "POST" });
      if (path) setDraft(path);
    } catch (e) { setMessage({ error: true, text: e.message }); }
    setBusy(null);
  };

  const save = async () => {
    setBusy("save");
    try {
      const s = await putJson("/api/settings", { outputDir: draft });
      load(s);
      setMessage({ text: "Đã lưu. Từ giờ audio tạo ra sẽ được lưu vào thư mục này." });
    } catch (e) { setMessage({ error: true, text: e.message }); }
    setBusy(null);
  };

  if (!saved) return <div className="settings-page"><h1>Cài đặt</h1>{message && <p className="error">{message.text}</p>}</div>;

  const changed = draft.trim() !== saved.outputDir;
  const isDefault = saved.outputDir === saved.defaultOutputDir;

  return (
    <div className="settings-page">
      <h1>Cài đặt</h1>
      <p className="sub">Các cài đặt này lưu trên máy này.</p>

      <section className="card setting">
        <div className="setting-head">
          <span className="setting-icon">{Icon.folder}</span>
          <div>
            <h3>Thư mục lưu audio</h3>
            <p className="hint">Mỗi bản đọc tạo ra được lưu vào đây dưới dạng file MP3.</p>
          </div>
        </div>

        <label className="label" htmlFor="output-dir">Đường dẫn</label>
        <div className="path-row">
          <input id="output-dir" type="text" value={draft} spellCheck={false} autoComplete="off"
            placeholder="Ví dụ: D:\Audio\Giong noi" onChange={(e) => { setDraft(e.target.value); setMessage(null); }}
            onKeyDown={(e) => { if (e.key === "Enter" && changed) save(); }} />
          <button onClick={pick} disabled={!!busy} title="Mở hộp thoại chọn thư mục">
            {busy === "pick" ? <span className="spinner dark" /> : Icon.folderOpen}
            {busy === "pick" ? "Đang mở…" : "Chọn thư mục…"}
          </button>
        </div>
        {busy === "pick" && <p className="hint">Hộp thoại chọn thư mục đã mở. Nếu không thấy, hãy xem trên thanh tác vụ.</p>}

        <div className="setting-meta">
          {saved.free != null && <span>Ổ đang dùng còn trống <b>{gb(saved.free)}</b></span>}
          {!isDefault && (
            <button className="link" onClick={() => setDraft(saved.defaultOutputDir)}>Dùng thư mục mặc định</button>
          )}
        </div>

        {message && <p className={message.error ? "error" : "ok"} role={message.error ? "alert" : "status"}>
          {!message.error && Icon.check}{message.text}
        </p>}

        <div className="setting-foot">
          <button onClick={() => api("/api/settings/open", { method: "POST" }).catch((e) => setMessage({ error: true, text: e.message }))}>
            {Icon.folder}Mở thư mục
          </button>
          <span className="faint">Bài đã tạo trước đó vẫn ở chỗ cũ và vẫn nghe được.</span>
          <button className="primary" disabled={!changed || !draft.trim() || !!busy} onClick={save}>
            {busy === "save" ? "Đang lưu…" : "Lưu"}
          </button>
        </div>
      </section>
    </div>
  );
}
