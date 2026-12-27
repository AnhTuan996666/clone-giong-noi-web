"use client";

import { useMemo, useState } from "react";
import type { Voice } from "@/lib/types";
import type { LibraryTab } from "@/stores/app-store";
import { plain } from "@/lib/format";
import { useVoicePreview } from "@/hooks/use-voice-preview";
import { useVoices } from "@/hooks/use-voices";
import { Icon } from "../ui";
import { PreviewButton } from "./PreviewButton";
import { FILTERS, voiceTags } from "./voice-meta";

interface VoiceBrowserProps {
  tab: LibraryTab;
  setTab: (tab: LibraryTab) => void;
  /** Bấm Dùng ở một giọng. */
  onUse: (voice: Voice) => void;
  /** Mở trang Clone. Không có thì ẩn nút. */
  onAdd?: () => void;
  /** false thì dừng nghe thử (vd. hộp thoại đã đóng). */
  active?: boolean;
}

// Danh sách giọng có tab Thư viện / Giọng của tôi, tìm kiếm, lọc và nghe thử.
// Dùng ở trang Thư viện giọng và trong hộp thoại chọn giọng.
export function VoiceBrowser({ tab, setTab, onUse, onAdd, active = true }: VoiceBrowserProps) {
  const { voices, presets, selected, busy, remove } = useVoices();
  const preview = useVoicePreview(active);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<string[]>([]);

  const list = tab === "mine" ? voices : presets;
  const shown = useMemo(() => {
    const q = plain(query.trim());
    const tests = FILTERS.filter((f) => filters.includes(f.label));
    return list.filter((v) => (!q || plain([v.name, ...voiceTags(v)].join(" ")).includes(q)) && tests.every((f) => f.test(v)));
  }, [list, query, filters]);
  const toggle = (label: string) => setFilters((old) => (old.includes(label) ? old.filter((x) => x !== label) : [...old, label]));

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
                  onClick={() => remove(v)}>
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
