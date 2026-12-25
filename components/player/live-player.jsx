"use client";

import { useEffect, useRef, useState } from "react";
import { partUrl, sleep } from "@/lib/client/api";
import { clock } from "@/lib/client/format";
import Avatar from "../ui/avatar";
import { Icon } from "../ui/icons";

// Phát trực tiếp trong lúc đang tạo. Các đoạn được nối liền bằng Web Audio nên không hở giữa đoạn.
// Chưa phát ngay: đo xem máy tạo nhanh hay chậm hơn tốc độ nghe, rồi chờ đủ phần đệm để từ lúc
// bắt đầu là phát một mạch đến hết, không phải dừng chờ giữa chừng.
export default function LivePlayer({ item, onState, onEnd }) {
  const ctx = useRef(null);
  const st = useRef(null);
  const [view, setView] = useState({ phase: "buffering", time: 0, wait: null, paused: false });
  const { stream, ready = 0, total = 0, done } = item;

  useEffect(() => {
    const c = new (window.AudioContext || window.webkitAudioContext)();
    ctx.current = c;
    st.current = { buffers: [], arrivals: [], fetched: 0, scheduled: 0, ended: 0, nextTime: 0, base: 0, played: 0, phase: "buffering", alive: true };
    return () => { st.current.alive = false; c.close().catch(() => {}); };
  }, [stream]);

  const info = useRef({});
  info.current = { ready, total, done, onEnd, onState };

  // Ước lượng còn phải chờ bao lâu (giây âm thanh cần đệm thêm) trước khi phát.
  const needMore = () => {
    const s = st.current, { total: n, done: fin } = info.current;
    const have = s.buffers.length;
    if (fin && have >= n) return 0;
    const durs = s.buffers.map((b) => b.duration);
    const avg = durs.reduce((x, y) => x + y, 0) / Math.max(1, durs.length);
    let g = 1.4; // giây tạo cho mỗi giây âm thanh, đoán trước khi đo được
    if (have >= 2) {
      const span = (s.arrivals[have - 1] - s.arrivals[0]) / 1000;
      const audio = durs.slice(1).reduce((x, y) => x + y, 0);
      if (audio > 0) g = span / audio;
    }
    const buffered = durs.slice(s.scheduled).reduce((x, y) => x + y, 0);
    const remaining = avg * Math.max(0, n - have);
    // Phát hết phần đệm mất `buffered` giây, trong lúc đó tạo được buffered / g giây âm thanh.
    // Đủ khi phần còn lại tạo xong trước khi nghe hết: remaining * g <= buffered + remaining.
    const lack = remaining * Math.max(0, g - 1) * 1.15 + 1 - buffered;
    return Math.max(0, lack);
  };

  const pump = () => {
    const s = st.current, c = ctx.current;
    if (!s?.alive) return;
    const { total: n, done: fin } = info.current;
    if (fin && s.ended >= n && s.ended === s.scheduled && !s.over) { s.over = true; info.current.onEnd?.(); return; } // hết bài
    if (s.phase === "buffering") {
      const lack = needMore();
      if (lack > 0 || s.buffers.length <= s.scheduled) {
        setView((v) => ({ ...v, phase: "buffering", wait: s.buffers.length ? lack : null }));
        return;
      }
      s.phase = "playing";
      s.nextTime = c.currentTime + 0.12;
      s.base = s.nextTime - s.played;
      c.resume().catch(() => {});
    }
    while (s.scheduled < s.buffers.length) {
      const src = c.createBufferSource();
      src.buffer = s.buffers[s.scheduled];
      src.connect(c.destination);
      src.start(Math.max(s.nextTime, c.currentTime + 0.02));
      s.nextTime = Math.max(s.nextTime, c.currentTime + 0.02) + src.buffer.duration;
      src.onended = () => {
        s.ended++;
        s.played += src.buffer.duration;
        if (s.ended < s.scheduled || !s.alive) return;
        s.phase = "buffering";
        pump(); // hụt đệm: chờ đủ lại rồi mới phát tiếp
      };
      s.scheduled++;
    }
    setView((v) => ({ ...v, phase: "playing", wait: null, paused: c.state === "suspended" }));
  };

  // Tải và giải mã các đoạn mới theo đúng thứ tự.
  useEffect(() => {
    const s = st.current, c = ctx.current;
    if (!s || s.loading) return;
    s.loading = true;
    (async () => {
      while (s.alive && s.fetched < info.current.ready) {
        const i = s.fetched;
        try {
          const res = await fetch(partUrl(stream, i));
          if (!res.ok) throw new Error(String(res.status));
          const buf = await c.decodeAudioData(await res.arrayBuffer());
          if (!s.alive) return;
          s.buffers[i] = buf;
          s.arrivals[i] = performance.now();
          s.fetched++;
          pump();
        } catch {
          await sleep(800); // đoạn chưa ghi xong, thử lại
        }
      }
      s.loading = false;
    })();
  }, [stream, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { pump(); }, [done, total]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cập nhật đồng hồ.
  useEffect(() => {
    const t = setInterval(() => {
      const s = st.current, c = ctx.current;
      if (!s || !c) return;
      const time = s.phase === "playing" ? Math.max(0, c.currentTime - s.base) : s.played;
      setView((v) => ({ ...v, time, paused: c.state === "suspended" && s.phase === "playing" }));
    }, 250);
    return () => clearInterval(t);
  }, [stream]);

  const playing = view.phase === "playing" && !view.paused;
  useEffect(() => { onState?.(playing); }, [playing, onState]);

  const toggle = () => {
    const c = ctx.current;
    if (!c || view.phase !== "playing") return;
    if (c.state === "running") c.suspend(); else c.resume();
  };
  const fill = total ? (ready / total) * 100 : 0;
  const label = view.phase === "playing"
    ? `Phát trực tiếp ${ready}/${total || "?"}`
    : view.wait != null ? `Tạo trước… ~${Math.ceil(view.wait)} giây âm thanh` : `Đang tạo ${ready}/${total || "?"}`;

  return (
    <div className="player card live" role="region" aria-label="Trình phát">
      <Avatar name={item.voice} size="xl" />
      <p className="player-title" title={item.text}><b>{item.voice}:</b> {item.text}</p>
      <div className="player-mid">
        <div className="player-buttons">
          <button className="icon-btn big" disabled aria-label="Lùi 10 giây">{Icon.back}</button>
          <button className="play-main" disabled={view.phase !== "playing"} aria-label={playing ? "Tạm dừng" : "Phát"} onClick={toggle}>
            {view.phase !== "playing" ? <span className="spinner" /> : playing ? Icon.pause : Icon.play}
          </button>
          <button className="icon-btn big" disabled aria-label="Tới 10 giây">{Icon.forward}</button>
        </div>
        <div className="player-bar">
          <span>{clock(view.time)}</span>
          <div className="live-bar" aria-hidden="true"><i style={{ width: `${fill}%` }} /></div>
          <span className="live-tag">{label}</span>
        </div>
      </div>
      <span className="icon-btn big off" aria-hidden="true" title="Tải được khi tạo xong">{Icon.download}</span>
    </div>
  );
}
