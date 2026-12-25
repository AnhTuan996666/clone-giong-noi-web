import { audioUrl } from "@/lib/client/api";
import { dayLabel, hour } from "@/lib/client/format";
import { Icon } from "../ui/icons";

// Tab Lịch sử: các bài đang tạo / đang chờ ở trên, các bản đã đọc nhóm theo ngày ở dưới.
export default function HistoryPanel({ hidden, queue, streamId, history, current, playing, onListen, onCancel, onPlay, onRemove, onRestore }) {
  return (
    <div className="history" hidden={hidden}>
      {queue.map((q, i) => <QueueRow key={q.id} q={q} index={i} live={streamId === q.id} onListen={onListen} onCancel={onCancel} />)}
      {history.map((r, i) => {
        const group = dayLabel(r.at);
        const on = current?.file === r.file;
        return (
          <div key={r.file}>
            {(i === 0 || dayLabel(history[i - 1].at) !== group) && <p className="h-group">{group}</p>}
            <div className={`h-row ${on ? "on" : ""}`}>
              <button className="h-play" onClick={() => onPlay(r)} aria-label={on && playing ? "Tạm dừng" : "Phát"}>
                {on && playing ? Icon.pause : Icon.play}
              </button>
              <span className="h-text" title={r.text}>
                <b>{r.text}</b>
                <small>{r.voice} · {hour(r.at)}</small>
              </span>
              <span className="h-actions">
                <button className="icon-btn" aria-label="Xoá bản đọc" title="Xoá bản đọc (xoá cả file trong data/outputs)"
                  onClick={() => onRemove(r)}>{Icon.trash}</button>
                <button className="icon-btn" aria-label="Đưa văn bản về ô soạn" title="Đưa văn bản này về ô soạn"
                  onClick={() => onRestore(r)}>{Icon.restore}</button>
                <a className="icon-btn" href={audioUrl(r.file, true)} aria-label="Tải MP3" title="Tải MP3">{Icon.download}</a>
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

function QueueRow({ q, index, live, onListen, onCancel }) {
  const label = q.step ? `Đang tạo ${q.step}/${q.total} đoạn…` : index === 0 ? "Đang chuẩn bị…" : `Đang chờ (thứ ${index})`;
  return (
    <div className={`h-row pending ${live ? "on" : ""}`} aria-live="polite">
      <button className="h-play" disabled={!q.step} aria-label="Nghe trực tiếp" onClick={() => onListen(q)}>
        {live || !q.step ? <span className="spinner dark" /> : Icon.play}
      </button>
      <span className="h-text" title={q.text}>
        <b>{label}</b>
        <small>{q.voice} · {q.text.slice(0, 60)}</small>
      </span>
      <button className="small" onClick={() => onCancel(q)}>{q.step ? "Dừng" : "Huỷ"}</button>
    </div>
  );
}
