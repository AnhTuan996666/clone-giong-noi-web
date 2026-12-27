"use client";

import { fileSize } from "@/lib/format";
import { Icon } from "@/components/ui";
import { useOutputFolder } from "@/hooks/use-output-folder";

// Trang Cài đặt: chọn thư mục lưu audio. Logic nằm trong hooks/use-output-folder.
export default function SettingsPage() {
  const { saved, draft, setDraft, busy, message, changed, pick, save, open, resetToDefault } = useOutputFolder();

  if (!saved) return <div className="settings-page"><h1>Cài đặt</h1>{message && <p className="error">{message.text}</p>}</div>;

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
            placeholder="Ví dụ: D:\Audio\Giong noi" onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") save(); }} />
          <button onClick={pick} disabled={!!busy} title="Mở hộp thoại chọn thư mục">
            {busy === "pick" ? <span className="spinner dark" /> : Icon.folderOpen}
            {busy === "pick" ? "Đang mở…" : "Chọn thư mục…"}
          </button>
        </div>
        {busy === "pick" && <p className="hint">Hộp thoại chọn thư mục đã mở. Nếu không thấy, hãy xem trên thanh tác vụ.</p>}

        <div className="setting-meta">
          {saved.free != null && <span>Ổ đang dùng còn trống <b>{fileSize(saved.free)}</b></span>}
          {!isDefault && (
            <button className="link" onClick={resetToDefault}>Dùng thư mục mặc định</button>
          )}
        </div>

        {message && <p className={message.error ? "error" : "ok"} role={message.error ? "alert" : "status"}>
          {!message.error && Icon.check}{message.text}
        </p>}

        <div className="setting-foot">
          <button onClick={open}>
            {Icon.folder}Mở thư mục
          </button>
          <span className="faint">Bài đã tạo trước đó vẫn ở chỗ cũ và vẫn nghe được.</span>
          <button className="primary" disabled={!changed || !!busy} onClick={save}>
            {busy === "save" ? "Đang lưu…" : "Lưu"}
          </button>
        </div>
      </section>
    </div>
  );
}
