"use client";

import type { Ref } from "react";
import type { HistoryItem, LiveStream, PlayerHandle } from "@/lib/types";
import { useAudioFile } from "@/hooks/use-audio-file";
import { getAudioUrl } from "@/services/speech-api";
import { Icon } from "../ui";
import { LivePlayer } from "./LivePlayer";
import { PlayerFrame, TimeBar } from "./PlayerFrame";

interface PlayerProps {
  /** Bản trong lịch sử, hoặc bản đang tạo để phát trực tiếp. */
  item: HistoryItem | LiveStream | null;
  onState?: (playing: boolean) => void;
  onStreamEnd?: () => void;
  ref?: Ref<PlayerHandle>;
}

// Thanh phát: phát bản đang chọn trong lịch sử, hoặc phát trực tiếp bản đang tạo.
export function Player({ item, onState, onStreamEnd, ref }: PlayerProps) {
  const { audioRef, audioEvents, time, length, playing, toggle, seek } = useAudioFile(ref, onState);

  const isLive = item != null && "stream" in item;
  if (isLive) {
    return <LivePlayer key={item.stream} item={item} onState={onState} onEnd={onStreamEnd} />;
  }

  if (!item) {
    return <PlayerFrame item={null} main={{ label: "Phát", icon: Icon.play }} bar={<TimeBar time={0} length={0} />} />;
  }

  return (
    <PlayerFrame item={item} main={{ label: playing ? "Tạm dừng" : "Phát", icon: playing ? Icon.pause : Icon.play, onClick: toggle }}
      onBack={() => seek(time - 10)} onForward={() => seek(time + 10)}
      bar={<TimeBar time={time} length={length} onSeek={seek} />} download={getAudioUrl(item.file, true)}>
      <audio ref={audioRef} src={getAudioUrl(item.file)} preload="metadata" autoPlay={!!item.auto} {...audioEvents} />
    </PlayerFrame>
  );
}
