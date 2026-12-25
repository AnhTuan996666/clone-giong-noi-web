"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cancelJob, getJob, postJson } from "@/lib/client/api";
import { KEYS } from "@/lib/client/storage";
import useStored from "./use-stored";

const POLL_MS = 700;

/**
 * Hàng chờ đọc văn bản và phát trực tiếp.
 *
 * - Bấm Tạo lúc nào cũng được: bài mới vào hàng chờ, máy đọc lần lượt từng bài.
 * - Hàng chờ lưu trong trình duyệt nên F5 giữa chừng vẫn theo dõi tiếp.
 * - Khi "đi theo" (follow), thanh phát tự phát trực tiếp lần lượt từng bài, theo thứ tự bấm Tạo,
 *   kể cả bài đã xong trong lúc đang nghe bài trước. Người dùng tự chọn bài khác thì thôi đi theo.
 *
 * onDone(item)   một bài vừa xong, item = { text, voice, speed, pitch, volume, file, at }
 * onError(text)  có lỗi cần báo
 * onListened(item) nghe trực tiếp xong một bài: nạp file hoàn chỉnh vào thanh phát để tua và tải
 */
export default function useSpeakQueue({ onDone, onError, onListened }) {
  const [queue, setQueue] = useStored(KEYS.queue, []); // [{ id, text, voice, preset, ...settings, at, step, total }]
  const [finished, setFinished] = useState({}); // mã việc → { final, total, at }: đã xong mà chưa nghe trực tiếp
  const [streamId, setStreamId] = useState(null); // bài đang phát trực tiếp
  const [follow, setFollow] = useState(true);

  const played = useRef(new Set()); // bài đã nghe trực tiếp xong (hoặc người dùng bỏ qua)
  const ref = useRef({});
  ref.current = { queue, finished, streamId, follow, onDone, onError, onListened };

  const enqueue = useCallback(async (request) => {
    const { job } = await postJson("/api/speak", request);
    ref.current.queue.forEach((x) => played.current.delete(x.id)); // đi theo lại cả các bài đang chờ
    setQueue((old) => [...old, { ...request, text: request.text.trim(), id: job, at: Date.now() }]);
    setFollow(true);
  }, [setQueue]);

  const cancel = useCallback((q) => {
    cancelJob(q.id);
    if (!q.step) setQueue((old) => old.filter((x) => x.id !== q.id)); // chưa bắt đầu: bỏ khỏi hàng chờ ngay
  }, [setQueue]);

  /** Bấm nghe trực tiếp một bài đang tạo. */
  const listen = useCallback((q) => {
    played.current.delete(q.id);
    setFollow(true);
    setStreamId(q.id);
  }, []);

  /** Người dùng tự chọn bài trong lịch sử. */
  const stopFollow = useCallback(() => {
    ref.current.queue.forEach((q) => played.current.add(q.id));
    setFinished({});
    setStreamId(null);
    setFollow(false);
  }, []);

  // Hỏi tiến độ mọi bài trong hàng chờ.
  useEffect(() => {
    if (!queue.length) return;
    let stop = false;
    let leaving = false; // trang đang tải lại: không sửa hàng chờ đã lưu nữa
    const leave = () => { leaving = true; };
    window.addEventListener("pagehide", leave);
    const tick = async () => {
      for (const q of ref.current.queue) {
        let j;
        try {
          j = await getJob(q.id);
        } catch (e) {
          // Không kết nối được (mạng chập chờn, hoặc F5 huỷ yêu cầu đang dở): giữ bài, lần sau hỏi lại.
          if (e.status !== 404) continue;
          // 404: web vừa khởi động lại nên mất việc này.
          j = { status: "error", message: "Web vừa khởi động lại nên bài đang tạo bị dừng. Hãy bấm Tạo lại." };
        }
        if (stop || leaving) return;
        if (j.status === "running") {
          if (j.step !== q.step || j.total !== q.total) {
            setQueue((old) => old.map((x) => (x.id === q.id ? { ...x, step: j.step, total: j.total } : x)));
          }
          continue;
        }
        setQueue((old) => old.filter((x) => x.id !== q.id));
        const { follow: following, streamId: streaming } = ref.current;
        if (j.status === "done") {
          const { text, voice, speed, pitch, volume } = q;
          const item = { text, voice, speed, pitch, volume, file: j.file, at: Date.now() };
          ref.current.onDone(item);
          // Bài xong vẫn được nghe trực tiếp từ các đoạn đã lưu, theo đúng thứ tự.
          if (following) setFinished((f) => ({ ...f, [q.id]: { final: item, total: j.total, at: q.at } }));
        } else {
          if (streaming === q.id) setFinished((f) => ({ ...f, [q.id]: { final: null, total: q.step ?? 0, at: q.at } }));
          if (j.status !== "cancelled") ref.current.onError(j.message || "Có lỗi khi tạo giọng nói.");
        }
      }
    };
    const t = setInterval(tick, POLL_MS);
    tick();
    return () => { stop = true; clearInterval(t); window.removeEventListener("pagehide", leave); };
  }, [queue.length, setQueue]);

  // Đang đi theo mà không phát gì: phát bài cũ nhất chưa nghe đã có đoạn đọc xong.
  useEffect(() => {
    if (!follow || streamId) return;
    const next = [
      ...queue.filter((q) => q.step > 0).map((q) => ({ id: q.id, at: q.at })),
      ...Object.entries(finished).map(([id, f]) => ({ id, at: f.at })),
    ].sort((a, b) => a.at - b.at).find((c) => !played.current.has(c.id));
    if (next) setStreamId(next.id);
  }, [queue, finished, follow, streamId]);

  const streamEnd = useCallback(() => {
    const id = ref.current.streamId;
    played.current.add(id);
    setStreamId(null);
    const final = ref.current.finished[id]?.final;
    if (final) ref.current.onListened(final);
    setFinished(({ [id]: _, ...rest }) => rest); // eslint-disable-line no-unused-vars
  }, []);

  // Thông tin cho thanh phát trực tiếp.
  let live = null;
  if (streamId) {
    const q = queue.find((x) => x.id === streamId);
    const f = finished[streamId];
    if (q) live = { stream: q.id, voice: q.voice, text: q.text, ready: q.step ?? 0, total: q.total ?? 0, done: false };
    else if (f) live = { stream: streamId, voice: f.final?.voice ?? "", text: f.final?.text ?? "", ready: f.total, total: f.total, done: true };
  }

  return { queue, enqueue, cancel, listen, stopFollow, streamId, live, streamEnd };
}
