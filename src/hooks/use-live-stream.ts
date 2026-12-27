"use client";

import { useEffect, useRef, useState } from "react";
import type { LiveStream, LiveView } from "@/lib/types";
import { sleep } from "@/services/api-client";
import { getLivePart } from "@/services/speech-api";

// Phát trực tiếp trong lúc đang tạo. Các đoạn được nối liền bằng Web Audio nên không hở giữa đoạn.
// Chưa phát ngay: đo xem máy tạo nhanh hay chậm hơn tốc độ nghe, rồi chờ đủ phần đệm để từ lúc
// bắt đầu là phát một mạch đến hết, không phải dừng chờ giữa chừng.

/** Trạng thái phát. Giữ trong ref (không phải state) vì Web Audio chạy ngoài vòng render của React. */
interface StreamState {
  /** Các đoạn đã tải và giải mã, theo thứ tự. */
  buffers: AudioBuffer[];
  /** Thời điểm (ms) từng đoạn tải về, để đo tốc độ tạo. */
  arrivals: number[];
  /** Số đoạn đã tải. */
  fetched: number;
  /** Số đoạn đã xếp lịch phát. */
  scheduled: number;
  /** Số đoạn đã phát xong. */
  ended: number;
  /** Thời điểm (theo đồng hồ AudioContext) đoạn kế tiếp bắt đầu. */
  nextTime: number;
  /** Đồng hồ AudioContext lúc giây 0 của bài, để tính giây đang phát. */
  base: number;
  /** Số giây đã phát xong. */
  played: number;
  phase: "buffering" | "playing";
  /** false khi đã đổi bài hoặc rời trang: dừng mọi việc đang chạy. */
  alive: boolean;
  /** Đang có vòng tải đoạn chạy. */
  loading: boolean;
  /** Đã báo hết bài. */
  over: boolean;
}

function newStreamState(): StreamState {
  return {
    buffers: [], arrivals: [], fetched: 0, scheduled: 0, ended: 0, nextTime: 0, base: 0, played: 0,
    phase: "buffering", alive: true, loading: false, over: false,
  };
}

/** Giây tạo cho mỗi giây âm thanh, đoán trước khi đo được. */
const GUESS_GENERATE_RATE = 1.4;

/** onState: báo ra ngoài mỗi khi chuyển giữa đang phát và dừng. onEnd: phát hết bài. */
export function useLiveStream(item: LiveStream, onState?: (playing: boolean) => void, onEnd?: () => void) {
  const audioContext = useRef<AudioContext | null>(null);
  const streamState = useRef<StreamState | null>(null);
  const [view, setView] = useState<LiveView>({ phase: "buffering", time: 0, wait: null, paused: false });
  const { stream, ready, total, done } = item;

  // Giá trị mới nhất cho các hàm chạy từ sự kiện Web Audio.
  const latest = useRef({ ready, total, done, onEnd });
  useEffect(() => {
    latest.current = { ready, total, done, onEnd };
  });

  // Mỗi bài một AudioContext riêng. Đổi bài hoặc rời trang thì đóng lại.
  useEffect(() => {
    const context = new AudioContext();
    const state = newStreamState();
    audioContext.current = context;
    streamState.current = state;
    return () => {
      state.alive = false;
      context.close().catch(() => {});
    };
  }, [stream]);

  // Còn phải đệm thêm bao nhiêu giây âm thanh trước khi phát được một mạch đến hết.
  const secondsStillNeeded = (state: StreamState): number => {
    const { total: totalParts, done: finished } = latest.current;
    const partsHave = state.buffers.length;
    if (finished && partsHave >= totalParts) return 0;

    const durations = state.buffers.map((buffer) => buffer.duration);
    const averagePart = sum(durations) / Math.max(1, durations.length);

    let generateRate = GUESS_GENERATE_RATE;
    if (partsHave >= 2) {
      const elapsedSeconds = (state.arrivals[partsHave - 1] - state.arrivals[0]) / 1000;
      const audioSeconds = sum(durations.slice(1));
      if (audioSeconds > 0) generateRate = elapsedSeconds / audioSeconds;
    }

    const buffered = sum(durations.slice(state.scheduled));
    const remaining = averagePart * Math.max(0, totalParts - partsHave);
    // Phát hết phần đệm mất `buffered` giây, trong lúc đó tạo được buffered / generateRate giây âm thanh.
    // Đủ khi phần còn lại tạo xong trước khi nghe hết. Cộng thêm 15% và 1 giây cho chắc.
    const lacking = remaining * Math.max(0, generateRate - 1) * 1.15 + 1 - buffered;
    return Math.max(0, lacking);
  };

  // Xếp lịch phát các đoạn đã có. Gọi lại mỗi khi có đoạn mới hoặc một đoạn phát xong.
  const schedule = () => {
    const state = streamState.current;
    const context = audioContext.current;
    if (!state?.alive || !context) return;
    const { total: totalParts, done: finished } = latest.current;

    const allPlayed = finished && state.ended >= totalParts && state.ended === state.scheduled;
    if (allPlayed && !state.over) {
      state.over = true;
      latest.current.onEnd?.();
      return;
    }

    if (state.phase === "buffering") {
      const lacking = secondsStillNeeded(state);
      const nothingNew = state.buffers.length <= state.scheduled;
      if (lacking > 0 || nothingNew) {
        setView((old) => ({ ...old, phase: "buffering", wait: state.buffers.length ? lacking : null }));
        return;
      }
      // Đủ đệm: bắt đầu phát.
      state.phase = "playing";
      state.nextTime = context.currentTime + 0.12;
      state.base = state.nextTime - state.played;
      context.resume().catch(() => {});
    }

    while (state.scheduled < state.buffers.length) {
      const buffer = state.buffers[state.scheduled];
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);

      const startAt = Math.max(state.nextTime, context.currentTime + 0.02);
      source.start(startAt);
      state.nextTime = startAt + buffer.duration;

      source.onended = () => {
        state.ended++;
        state.played += buffer.duration;
        if (state.ended < state.scheduled || !state.alive) return;
        // Phát hết đoạn đã có mà đoạn sau chưa tới: chờ đủ đệm lại rồi mới phát tiếp.
        state.phase = "buffering";
        schedule();
      };
      state.scheduled++;
    }
    setView((old) => ({ ...old, phase: "playing", wait: null, paused: context.state === "suspended" }));
  };
  const scheduleRef = useRef(schedule);
  useEffect(() => {
    scheduleRef.current = schedule;
  });

  // Tải và giải mã các đoạn mới theo đúng thứ tự.
  useEffect(() => {
    const state = streamState.current;
    const context = audioContext.current;
    if (!state || !context || state.loading) return;
    state.loading = true;

    (async () => {
      while (state.alive && state.fetched < latest.current.ready) {
        const index = state.fetched;
        try {
          const data = await getLivePart(stream, index);
          if (!data) throw new Error("chưa có đoạn này");
          const buffer = await context.decodeAudioData(data);
          if (!state.alive) return;
          state.buffers[index] = buffer;
          state.arrivals[index] = performance.now();
          state.fetched++;
          scheduleRef.current();
        } catch {
          await sleep(800); // đoạn chưa ghi xong, thử lại
        }
      }
      state.loading = false;
    })();
  }, [stream, ready]);

  // Tạo xong (hoặc biết tổng số đoạn): xem lại có phát được chưa, đã hết bài chưa.
  useEffect(() => {
    scheduleRef.current();
  }, [done, total]);

  // Cập nhật đồng hồ 4 lần mỗi giây.
  useEffect(() => {
    const timer = setInterval(() => {
      const state = streamState.current;
      const context = audioContext.current;
      if (!state || !context) return;
      const time = state.phase === "playing" ? Math.max(0, context.currentTime - state.base) : state.played;
      setView((old) => ({ ...old, time, paused: context.state === "suspended" && state.phase === "playing" }));
    }, 250);
    return () => clearInterval(timer);
  }, [stream]);

  const togglePause = () => {
    const context = audioContext.current;
    if (context?.state === "running") context.suspend();
    else context?.resume();
  };

  const playing = view.phase === "playing" && !view.paused;
  useEffect(() => {
    onState?.(playing);
  }, [playing, onState]);

  return { view, playing, togglePause };
}

function sum(numbers: number[]): number {
  return numbers.reduce((total, value) => total + value, 0);
}
