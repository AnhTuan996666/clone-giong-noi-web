"use client";

import { type CSSProperties, type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { HistoryItem, LiveStream } from "@/lib/types";
import { clock } from "@/lib/format";
import { audioUrl } from "@/services/speech-api";
import { Avatar, Icon } from "../ui";
import { LivePlayer } from "./LivePlayer";

/** Điều khiển thanh phát từ ngoài (vd. bấm Phát trong Lịch sử). */
export interface PlayerHandle {
  play: () => void;
  pause: () => void;
  toggle: () => void;
}

interface PlayerProps {
  /** Bản trong lịch sử, hoặc bản đang tạo để phát trực tiếp. */
  item: HistoryItem | LiveStream | null;
  onState?: (playing: boolean) => void;
  onStreamEnd?: () => void;
  ref?: Ref<PlayerHandle>;
}

const fillStyle = (percent: number) => ({ "--fill": `${percent}%` }) as CSSProperties;

function EmptyPlayer() {
  return (
    <div className="player card empty" role="region" aria-label="Trình phát">
      <span className="avatar xl empty-av">♪</span>
      <p className="player-title hint">Chưa có bản đọc nào</p>
      <div className="player-mid">
        <div className="player-buttons">
          <button className="icon-btn big" disabled aria-label="Lùi 10 giây">{Icon.back}</button>
          <button className="play-main" disabled aria-label="Phát">{Icon.play}</button>
          <button className="icon-btn big" disabled aria-label="Tới 10 giây">{Icon.forward}</button>
        </div>
        <div className="player-bar">
          <span>00:00</span>
          <input type="range" disabled aria-label="Vị trí phát" value={0} min={0} max={1} style={fillStyle(0)} readOnly />
          <span>00:00</span>
        </div>
      </div>
      <span className="icon-btn big off" aria-hidden="true">{Icon.download}</span>
    </div>
  );
}

// Thanh phát: phát bản đang chọn trong lịch sử, hoặc phát trực tiếp bản đang tạo.
export function Player({ item, onState, onStreamEnd, ref }: PlayerProps) {
  const audio = useRef<HTMLAudioElement>(null);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(NaN);
  const [playing, setPlaying] = useState(false);
  const stream = item && "stream" in item ? item : null;
  const file = item && !("stream" in item) ? item : null;

  useImperativeHandle(ref, () => ({
    play: () => { audio.current?.play().catch(() => {}); },
    pause: () => audio.current?.pause(),
    toggle: () => {
      const a = audio.current;
      if (a?.paused) a.play().catch(() => {});
      else a?.pause();
    },
  }), []);

  useEffect(() => { onState?.(playing); }, [playing, onState]);

  if (stream) return <LivePlayer key={stream.stream} item={stream} onState={onState} onEnd={onStreamEnd} />;
  if (!file) return <EmptyPlayer />;

  const seek = (t: number) => {
    const a = audio.current;
    if (a) a.currentTime = Math.max(0, Math.min(t, a.duration || t));
  };
  const fill = Number.isFinite(length) && length > 0 ? (time / length) * 100 : 0;

  return (
    <div className="player card" role="region" aria-label="Trình phát">
      {/* Đổi bài thì trình duyệt bắt đầu nạp lại (loadstart): đồng hồ về 0. */}
      <audio ref={audio} src={audioUrl(file.file)} preload="metadata" autoPlay={!!file.auto}
        onLoadStart={() => { setTime(0); setLength(NaN); }}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
        onDurationChange={(e) => setLength(e.currentTarget.duration)}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
      <Avatar name={file.voice} size="xl" />
      <p className="player-title" title={file.text}><b>{file.voice}:</b> {file.text}</p>
      <div className="player-mid">
        <div className="player-buttons">
          <button className="icon-btn big" aria-label="Lùi 10 giây" onClick={() => seek(time - 10)}>{Icon.back}</button>
          <button className="play-main" aria-label={playing ? "Tạm dừng" : "Phát"}
            onClick={() => (playing ? audio.current?.pause() : audio.current?.play().catch(() => {}))}>
            {playing ? Icon.pause : Icon.play}
          </button>
          <button className="icon-btn big" aria-label="Tới 10 giây" onClick={() => seek(time + 10)}>{Icon.forward}</button>
        </div>
        <div className="player-bar">
          <span>{clock(time)}</span>
          <input type="range" aria-label="Vị trí phát" min={0} max={Number.isFinite(length) ? length : 0} step={0.1} value={time}
            style={fillStyle(fill)} onChange={(e) => seek(Number(e.target.value))} />
          <span>{clock(length)}</span>
        </div>
      </div>
      <a className="icon-btn big" href={audioUrl(file.file, true)} aria-label="Tải MP3" title="Tải MP3">{Icon.download}</a>
    </div>
  );
}
