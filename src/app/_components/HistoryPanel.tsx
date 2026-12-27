"use client";

import type { HistoryItem, QueueItem } from "@/lib/types";
import { dayLabel, hour } from "@/lib/format";
import { Icon } from "@/components/ui";
import { getAudioUrl } from "@/services/speech-api";
import { useHistoryStore } from "@/stores/history-store";
import { useQueueStore } from "@/stores/queue-store";
import { usePick } from "@/hooks/use-pick";

interface HistoryPanelProps {
  hidden: boolean;
  onPlay: (item: HistoryItem) => void;
  onRemove: (item: HistoryItem) => void;
  /** Đưa văn bản của bài về ô soạn. */
  onRestore: (item: HistoryItem) => void;
}

// Tab Lịch sử: các bài đang tạo / đang chờ ở trên, các bản đã đọc nhóm theo ngày ở dưới.
export function HistoryPanel({ hidden, onPlay, onRemove, onRestore }: HistoryPanelProps) {
  const { queue, liveItemId, listenLive, cancelItem } = usePick(useQueueStore, "queue", "liveItemId", "listenLive", "cancelItem");
  const { history, currentItem, isPlaying } = usePick(useHistoryStore, "history", "currentItem", "isPlaying");

  return (
    <div className="history" hidden={hidden}>
      {queue.map((q, i) => <QueueRow key={q.id} item={q} index={i} live={liveItemId === q.id} onListen={listenLive} onCancel={cancelItem} />)}
      {history.map((r, i) => {
        const group = dayLabel(r.at);
        const on = currentItem?.file === r.file;
        return (
          <div key={r.file}>
            {(i === 0 || dayLabel(history[i - 1].at) !== group) && <p className="h-group">{group}</p>}
            <div className={`h-row ${on ? "on" : ""}`}>
              <button className="h-play" onClick={() => onPlay(r)} aria-label={on && isPlaying ? "Tạm dừng" : "Phát"}>
                {on && isPlaying ? Icon.pause : Icon.play}
              </button>
              <span className="h-text" title={r.text}>
                <b>{r.text}</b>
                <small>{r.voice} · {hour(r.at)}</small>
              </span>
              <span className="h-actions">
                <button className="icon-btn" aria-label="Xoá bản đọc" title="Xoá bản đọc (xoá cả file MP3 trên ổ)"
                  onClick={() => onRemove(r)}>{Icon.trash}</button>
                <button className="icon-btn" aria-label="Đưa văn bản về ô soạn" title="Đưa văn bản này về ô soạn"
                  onClick={() => onRestore(r)}>{Icon.restore}</button>
                <a className="icon-btn" href={getAudioUrl(r.file, true)} aria-label="Tải MP3" title="Tải MP3">{Icon.download}</a>
              </span>
            </div>
          </div>
        );
      })}
      {!queue.length && !history.length && (
        <div className="empty-state">
          {Icon.page}
          <p>Chưa có bản đọc nào.</p>
        </div>
      )}
    </div>
  );
}

interface QueueRowProps {
  item: QueueItem;
  /** Vị trí trong hàng chờ, 0 là bài đang làm. */
  index: number;
  live: boolean;
  onListen: (item: QueueItem) => void;
  onCancel: (item: QueueItem) => void;
}

function QueueRow({ item, index, live, onListen, onCancel }: QueueRowProps) {
  const label = item.step ? `Đang tạo ${item.step}/${item.total} đoạn…` : index === 0 ? "Đang chuẩn bị…" : `Đang chờ (thứ ${index})`;
  return (
    <div className={`h-row pending ${live ? "on" : ""}`} aria-live="polite">
      <button className="h-play" disabled={!item.step} aria-label="Nghe trực tiếp" onClick={() => onListen(item)}>
        {live || !item.step ? <span className="spinner dark" /> : Icon.play}
      </button>
      <span className="h-text" title={item.text}>
        <b>{label}</b>
        <small>{item.voice} · {item.text.slice(0, 60)}</small>
      </span>
      <button className="small" onClick={() => onCancel(item)}>{item.step ? "Dừng" : "Huỷ"}</button>
    </div>
  );
}
