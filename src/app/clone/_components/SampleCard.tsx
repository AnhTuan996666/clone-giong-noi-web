"use client";

import { shortClock as clock } from "@/lib/format";
import { Icon } from "@/components/ui";
import { useSamplePlayer } from "@/hooks/use-sample-player";
import type { Sample } from "@/stores/clone-store";

interface SampleCardProps {
  sample: Sample;
  /** Điểm bắt đầu đoạn mẫu (giây). */
  start: number;
  /** Độ dài đoạn mẫu sẽ dùng (giây). */
  span: number;
  minSeconds: number;
  /** Buộc dừng nghe, vd. khi đang clone. */
  paused: boolean;
  onStart: (start: number) => void;
  onMeasured: (seconds: number) => void;
  onRemove: () => void;
  onError: (message: string) => void;
}

// Đoạn mẫu đã chọn: nghe thử, chọn điểm bắt đầu, bỏ đi.
export function SampleCard({ sample, start, span, minSeconds, paused, onStart, onMeasured, onRemove, onError }: SampleCardProps) {
  const { audioRef, audioEvents, playing, toggle, stop } = useSamplePlayer({ start, span, paused, onError });
  const short = sample.seconds != null && sample.seconds < minSeconds;
  const max = Math.max(0, Math.floor((sample.seconds ?? 0) - span));

  return (
    <div className="sample-card">
      <div className="row">
        <button className="h-play" onClick={toggle} aria-label={playing ? "Dừng nghe" : "Nghe đoạn mẫu"}>
          {playing ? Icon.pause : Icon.play}
        </button>
        <span className="h-text">
          <b>{sample.title}</b>
          <small>{sample.seconds != null ? `Dài ${clock(sample.seconds)}` : "Đang đọc độ dài…"}</small>
        </span>
        <button className="icon-btn" aria-label="Bỏ đoạn mẫu" title="Bỏ đoạn mẫu" onClick={() => { stop(); onRemove(); }}>
          {Icon.trash}
        </button>
      </div>
      {short && <p className="error">Giọng mẫu ngắn quá, cần ít nhất {minSeconds} giây.</p>}
      {max > 0 && (
        <>
          <input type="range" aria-label="Điểm bắt đầu đoạn mẫu" min={0} max={max} value={start} aria-valuetext={clock(start)}
            onChange={(e) => { stop(); onStart(Number(e.target.value)); }} />
          <p className="hint">Dùng đoạn từ {clock(start)} đến {clock(start + span)}. Kéo để chọn đoạn nói rõ nhất.</p>
        </>
      )}
      {/* File thu bằng trình duyệt không ghi độ dài, nên đọc lại khi trình duyệt biết. */}
      <audio ref={audioRef} src={sample.url} {...audioEvents}
        onLoadedMetadata={(e) => { const d = e.currentTarget.duration; if (Number.isFinite(d)) onMeasured(d); }} />
    </div>
  );
}

export function SampleTips() {
  return (
    <div className="tips">
      <span className="tip-icon">{Icon.info}</span>
      <div>
        <p>Hãy dùng đoạn ghi âm rõ tiếng, nơi yên tĩnh. Tiếng vang, nhiều người cùng nói, nhạc nền hay tiếng ồn đều làm giọng clone kém giống.</p>
        <p>Nói liền mạch, đừng ngừng lâu giữa chừng: giọng clone sẽ bắt chước cả nhịp nói và chỗ ngừng của đoạn mẫu.</p>
      </div>
    </div>
  );
}
