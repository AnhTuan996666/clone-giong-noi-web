"use client";

import { type RefObject, useEffect } from "react";

/** Tạm dừng thẻ audio khi điều kiện đúng, vd. khi đang clone. */
export function usePauseWhen(audio: RefObject<HTMLAudioElement | null>, condition: boolean) {
  useEffect(() => { if (condition) audio.current?.pause(); }, [audio, condition]);
}
