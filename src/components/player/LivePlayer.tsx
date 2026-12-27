"use client";

import type { LiveStream } from "@/lib/types";
import { clock } from "@/lib/format";
import { useLiveStream } from "@/hooks/use-live-stream";
import { Icon } from "../ui";
import { PlayerFrame } from "./PlayerFrame";

interface LivePlayerProps {
  item: LiveStream;
  onState?: (playing: boolean) => void;
  /** Đã phát hết bài. */
  onEnd?: () => void;
}

// Thanh phát trực tiếp bài đang tạo. Logic phát nằm trong hooks/use-live-stream.ts.
export function LivePlayer({ item, onState, onEnd }: LivePlayerProps) {
  const { view, playing, togglePause } = useLiveStream(item, onState, onEnd);
  const { ready, total } = item;

  const isPlaying = view.phase === "playing";
  const progress = total ? (ready / total) * 100 : 0;

  let label = `Đang tạo ${ready}/${total || "?"}`;
  if (isPlaying) label = `Phát trực tiếp ${ready}/${total || "?"}`;
  else if (view.wait != null) label = `Tạo trước… ~${Math.ceil(view.wait)} giây âm thanh`;

  let icon = <span className="spinner" />;
  if (isPlaying) icon = playing ? Icon.pause : Icon.play;

  return (
    <PlayerFrame item={item} live downloadHint="Tải được khi tạo xong"
      main={{ label: playing ? "Tạm dừng" : "Phát", icon, onClick: isPlaying ? togglePause : undefined }}
      bar={<>
        <span>{clock(view.time)}</span>
        <div className="live-bar" aria-hidden="true"><i style={{ width: `${progress}%` }} /></div>
        <span className="live-tag">{label}</span>
      </>} />
  );
}
