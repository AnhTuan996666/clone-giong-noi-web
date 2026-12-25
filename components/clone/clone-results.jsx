import { audioUrl } from "@/lib/client/api";
import Avatar from "../ui/avatar";

// Các giọng vừa clone trong lần mở trang này, kèm bản đọc thử.
// results: [{ name, status: "loading" | "done" | "error", file, message }]
export default function CloneResults({ results, autoPlay, onUse }) {
  return (
    <section className="clone-results">
      {results.length ? results.map((r) => (
        <div key={r.name} className="result-card">
          <Avatar name={r.name} size="lg" />
          <div className="result-main">
            <b>{r.name}</b>
            {r.status === "loading" && <small className="faint"><span className="spinner dark" /> Đang đọc thử…</small>}
            {r.status === "error" && <small className="error">{r.message}</small>}
            {r.status === "done" && r.file && <audio controls autoPlay={autoPlay} src={audioUrl(r.file)} />}
            {r.status === "done" && !r.file && <small className="faint">Đã clone xong</small>}
          </div>
          <button className="use" onClick={() => onUse?.(r.name)}>Dùng giọng này</button>
        </div>
      )) : <p className="empty-results">Giọng vừa clone sẽ hiện ở đây</p>}
    </section>
  );
}
