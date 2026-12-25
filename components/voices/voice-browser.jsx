"use client";

import { useMemo, useState } from "react";
import { plain } from "@/lib/client/format";
import useVoicePreview from "@/hooks/use-voice-preview";
import { Icon } from "../ui/icons";
import PreviewButton from "./preview-button";
import { FILTERS, voiceTags } from "./voice-meta";

// Danh sách giọng có tab Thư viện / Giọng của tôi, tìm kiếm, lọc và nghe thử.
// Dùng ở trang Thư viện giọng và trong hộp thoại chọn giọng.
export default function VoiceBrowser({ presets, voices, selected, onUse, onRemove, onAdd, busy, tab, setTab, active = true }) {
  const [query, setQuery] = useState("");
  const preview = useVoicePreview(active);
  const [filters, setFilters] = useState([]);
  const list = tab === "mine" ? voices.map((v) => ({ ...v, preset: false })) : presets;
  const shown = useMemo(() => {
    const q = plain(query.trim());
    return list.filter((v) => (!q || plain([v.name, ...voiceTags(v)].join(" ")).includes(q))
      && filters.every((f) => FILTERS.find((x) => x.label === f).test(v)));
  }, [list, query, filters]);
  const toggle = (f) => setFilters((old) => (old.includes(f) ? old.filter((x) => x !== f) : [...old, f]));

  return (
    <div className="browser">
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "library"} onClick={() => setTab("library")}>Thư viện</button>
        <button role="tab" aria-selected={tab === "mine"} onClick={() => setTab("mine")}>
          Giọng của tôi {voices.length > 0 && <span className="count-badge">{voices.length}</span>}
        </button>
      </div>
      <div className="search">
        {Icon.search}
        <input type="search" aria-label="Tìm giọng" placeholder="Tìm theo tên, giới tính, vùng miền…" value={query}
          onChange={(e) => setQuery(e.target.value)} />
      </div>
      {tab === "library" && (
        <div className="row filters">
          <span className="hint">Lọc:</span>
          {FILTERS.map((f) => (
            <button key={f.label} className="chip" aria-pressed={filters.includes(f.label)} onClick={() => toggle(f.label)}>
              {f.label}
            </button>
          ))}
        </div>
      )}
      <ul className="voice-list">
        {shown.map((v) => {
          const on = selected?.id === v.id;
          return (
            <li key={v.id} className={on ? "on" : ""}>
              <PreviewButton voice={v} state={preview.state} onClick={() => preview.toggle(v)} />
              <div className="voice-info">
                <b>{v.name}{v.featured != null && <span className="star" title="Giọng nổi bật"> ★</span>}</b>
                <div className="tags">{voiceTags(v).map((t) => <span key={t}>{t}</span>)}</div>
                {preview.state.id === v.id && preview.state.status === "error" && (
                  <small className="error">{preview.state.message}</small>
                )}
              </div>
              {!v.preset && (
                <button className="icon-btn" disabled={busy} aria-label={`Xoá giọng ${v.name}`} title="Xoá giọng"
                  onClick={() => onRemove(v)}>
                  {Icon.trash}
                </button>
              )}
              <button className={on ? "use on" : "use"} onClick={() => onUse(v)} aria-pressed={on}>
                {on ? "Đang dùng" : "Dùng"}
              </button>
            </li>
          );
        })}
      </ul>
      {!shown.length && (
        <div className="empty-state">
          <p>{tab === "mine" && !voices.length ? "Bạn chưa clone giọng nào." : "Không có giọng nào khớp."}</p>
          {tab === "mine" && onAdd && <button className="primary" onClick={onAdd}>Clone giọng mới</button>}
        </div>
      )}
    </div>
  );
}
