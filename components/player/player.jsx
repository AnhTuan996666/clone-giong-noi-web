"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { audioUrl } from "@/lib/client/api";
import { clock } from "@/lib/client/format";
import Avatar from "../ui/avatar";
import { Icon } from "../ui/icons";
import LivePlayer from "./live-player";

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
        <div className="player-bar"><span>00:00</span><input type="range" disabled aria-label="Vị trí phát" value={0} min={0} max={1} style={{ "--fill": "0%" }} readOnly /><span>00:00</span></div>
      </div>
      <span className="icon-btn big off" aria-hidden="true">{Icon.download}</span>
    </div>
  );
}

// Thanh phát dưới khung soạn: phát bản đang chọn trong lịch sử, hoặc phát trực tiếp bản đang tạo (item.stream).
const Player = forwardRef(function Player({ item, onState, onStreamEnd }, ref) {
  const audio = useRef();
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(NaN);
  const [playing, setPlaying] = useState(false);
  const stream = item?.stream;
  const ended = () => setPlaying(false);

  useImperativeHandle(ref, () => ({
    play: () => audio.current?.play().catch(() => {}),
    pause: () => audio.current?.pause(),
    toggle: () => (audio.current?.paused ? audio.current.play().catch(() => {}) : audio.current?.pause()),
  }), []);

  useEffect(() => { setTime(0); setLength(NaN); }, [item?.file, stream]);
  useEffect(() => { onState?.(playing); }, [playing, onState]);

  if (!item) return <EmptyPlayer />;
  if (stream) return <LivePlayer key={stream} item={item} onState={onState} onEnd={onStreamEnd} />;

  const seek = (t) => { const a = audio.current; if (a) a.currentTime = Math.max(0, Math.min(t, a.duration || t)); };
  const fill = Number.isFinite(length) && length > 0 ? (time / length) * 100 : 0;

  return (
    <div className="player card" role="region" aria-label="Trình phát">
      <audio ref={audio} src={audioUrl(item.file)} preload="metadata" autoPlay={!!item.auto}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
        onDurationChange={(e) => setLength(e.currentTarget.duration)}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={ended} />
      <Avatar name={item.voice} size="xl" />
      <p className="player-title" title={item.text}><b>{item.voice}:</b> {item.text}</p>
      <div className="player-mid">
        <div className="player-buttons">
          <button className="icon-btn big" aria-label="Lùi 10 giây" onClick={() => seek(time - 10)}>{Icon.back}</button>
          <button className="play-main" aria-label={playing ? "Tạm dừng" : "Phát"}
            onClick={() => (playing ? audio.current.pause() : audio.current.play().catch(() => {}))}>
            {playing ? Icon.pause : Icon.play}
          </button>
          <button className="icon-btn big" aria-label="Tới 10 giây" onClick={() => seek(time + 10)}>{Icon.forward}</button>
        </div>
        <div className="player-bar">
          <span>{clock(time)}</span>
          <input type="range" aria-label="Vị trí phát" min={0} max={Number.isFinite(length) ? length : 0} step={0.1} value={time}
            style={{ "--fill": `${fill}%` }} onChange={(e) => seek(Number(e.target.value))} />
          <span>{clock(length)}</span>
        </div>
      </div>
      <a className="icon-btn big" href={audioUrl(item.file, true)} aria-label="Tải MP3" title="Tải MP3">{Icon.download}</a>
    </div>
  );
});

export default Player;
