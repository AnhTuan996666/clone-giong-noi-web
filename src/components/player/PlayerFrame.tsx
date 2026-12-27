import type { CSSProperties, ReactNode } from "react";
import { clock } from "@/lib/format";
import { Avatar, Icon } from "../ui";

interface PlayerFrameProps {
  /** Bài đang nạp. null: thanh phát trống. */
  item: { voice: string; text: string } | null;
  live?: boolean;
  /** Nút phát giữa. Không có onClick thì nút bị tắt. */
  main: { label: string; icon: ReactNode; onClick?: () => void };
  onBack?: () => void;
  onForward?: () => void;
  /** Phần dưới các nút: đồng hồ và thanh tiến độ. */
  bar: ReactNode;
  /** Link tải MP3. Không có thì nút tải bị tắt. */
  download?: string;
  downloadHint?: string;
  /** Thẻ audio (nếu có). */
  children?: ReactNode;
}

// Khung chung của thanh phát: ảnh giọng, tiêu đề, ba nút, thanh tiến độ, nút tải.
export function PlayerFrame({ item, live, main, onBack, onForward, bar, download, downloadHint, children }: PlayerFrameProps) {
  return (
    <div className={`player card${item ? "" : " empty"}${live ? " live" : ""}`} role="region" aria-label="Trình phát">
      {children}
      {item ? <Avatar name={item.voice} size="xl" /> : <span className="avatar xl empty-av">♪</span>}
      {item
        ? <p className="player-title" title={item.text}><b>{item.voice}:</b> {item.text}</p>
        : <p className="player-title hint">Chưa có bản đọc nào</p>}
      <div className="player-mid">
        <div className="player-buttons">
          <button className="icon-btn big" disabled={!onBack} aria-label="Lùi 10 giây" onClick={onBack}>{Icon.back}</button>
          <button className="play-main" disabled={!main.onClick} aria-label={main.label} onClick={main.onClick}>{main.icon}</button>
          <button className="icon-btn big" disabled={!onForward} aria-label="Tới 10 giây" onClick={onForward}>{Icon.forward}</button>
        </div>
        <div className="player-bar">{bar}</div>
      </div>
      {download
        ? <a className="icon-btn big" href={download} aria-label="Tải MP3" title="Tải MP3">{Icon.download}</a>
        : <span className="icon-btn big off" aria-hidden="true" title={downloadHint}>{Icon.download}</span>}
    </div>
  );
}

interface TimeBarProps {
  time: number;
  length: number;
  onSeek?: (time: number) => void;
}

/** Đồng hồ, thanh tua và độ dài. Không có onSeek thì thanh tua bị tắt. */
export function TimeBar({ time, length, onSeek }: TimeBarProps) {
  const known = Number.isFinite(length) && length > 0;
  const fill = known ? (time / length) * 100 : 0;
  return (
    <>
      <span>{clock(time)}</span>
      <input type="range" aria-label="Vị trí phát" min={0} max={known ? length : 1} step={0.1} value={time}
        disabled={!onSeek} readOnly={!onSeek} style={{ "--fill": `${fill}%` } as CSSProperties}
        onChange={(e) => onSeek?.(Number(e.target.value))} />
      <span>{clock(length)}</span>
    </>
  );
}
