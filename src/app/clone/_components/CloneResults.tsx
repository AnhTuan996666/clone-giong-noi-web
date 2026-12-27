"use client";

import { Avatar } from "@/components/ui";
import { getAudioUrl } from "@/services/speech-api";
import type { CloneResult } from "@/stores/clone-store";

interface CloneResultsProps {
  results: CloneResult[];
  onUse: (name: string) => void;
  onHeard: (name: string) => void;
}

// Các giọng vừa clone trong lần mở trang này, kèm bản đọc thử (tự phát khi xong).
export function CloneResults({ results, onUse, onHeard }: CloneResultsProps) {
  return (
    <section className="clone-results">
      {results.length ? results.map((r) => (
        <div key={r.name} className="result-card">
          <Avatar name={r.name} size="lg" />
          <div className="result-main">
            <b>{r.name}</b>
            {r.status === "loading" && <small className="faint"><span className="spinner dark" /> Đang đọc thử…</small>}
            {r.status === "error" && <small className="error">{r.message}</small>}
            {r.status === "done" && r.file && <audio controls autoPlay={!r.hasAutoPlayed} src={getAudioUrl(r.file)} onPlay={() => onHeard(r.name)} />}
            {r.status === "done" && !r.file && <small className="faint">Đã clone xong</small>}
          </div>
          <button className="use" onClick={() => onUse(r.name)}>Dùng giọng này</button>
        </div>
      )) : <p className="empty-results">Giọng vừa clone sẽ hiện ở đây</p>}
    </section>
  );
}
