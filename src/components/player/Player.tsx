"use client";

import { type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { HistoryItem, LiveStream } from "@/lib/types";
import { audioUrl } from "@/services/speech-api";
import { Icon } from "../ui";
import { LivePlayer } from "./LivePlayer";
import { PlayerFrame, TimeBar } from "./PlayerFrame";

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

// Thanh phát: phát bản đang chọn trong lịch sử, hoặc phát trực tiếp bản đang tạo.
export function Player({ item, onState, onStreamEnd, ref }: PlayerProps) {
  const audio = useRef<HTMLAudioElement>(null);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(NaN);
  const [playing, setPlaying] = useState(false);
  const stream = item && "stream" in item ? item : null;
  const file = item && !("stream" in item) ? item : null;

  // Chỉ dùng ref nên các hàm này không đổi giữa các lần render.
  const play = () => { audio.current?.play().catch(() => {}); };
  const pause = () => audio.current?.pause();
  const toggle = () => (audio.current?.paused ? play() : pause());
  useImperativeHandle(ref, () => ({ play, pause, toggle }));

  useEffect(() => { onState?.(playing); }, [playing, onState]);

  if (stream) return <LivePlayer key={stream.stream} item={stream} onState={onState} onEnd={onStreamEnd} />;
  if (!file) {
    return <PlayerFrame item={null} main={{ label: "Phát", icon: Icon.play }} bar={<TimeBar time={0} length={0} />} />;
  }

  const seek = (t: number) => {
    const a = audio.current;
    if (a) a.currentTime = Math.max(0, Math.min(t, a.duration || t));
  };

  return (
    <PlayerFrame item={file} main={{ label: playing ? "Tạm dừng" : "Phát", icon: playing ? Icon.pause : Icon.play, onClick: toggle }}
      onBack={() => seek(time - 10)} onForward={() => seek(time + 10)}
      bar={<TimeBar time={time} length={length} onSeek={seek} />} download={audioUrl(file.file, true)}>
      {/* Đổi bài thì trình duyệt bắt đầu nạp lại (loadstart): đồng hồ về 0. */}
      <audio ref={audio} src={audioUrl(file.file)} preload="metadata" autoPlay={!!file.auto}
        onLoadStart={() => { setTime(0); setLength(NaN); }}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
        onDurationChange={(e) => setLength(e.currentTarget.duration)}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
    </PlayerFrame>
  );
}
