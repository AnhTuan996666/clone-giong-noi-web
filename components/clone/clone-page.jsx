"use client";

import { useEffect, useRef, useState } from "react";
import { api, postJson, waitJob } from "@/lib/client/api";
import useRecorder from "@/hooks/use-recorder";
import { Icon } from "../ui/icons";
import Toggle from "../ui/toggle";
import CloneResults from "./clone-results";
import SampleCard, { SampleTips } from "./sample-card";
import SampleSource from "./sample-source";

const SAMPLE_SECONDS = 8; // độ dài đoạn mẫu model dùng
const MIN_SECONDS = 3;
const FAST_PACE = 1.3; // nhịp khi bật "Đọc nhanh hơn"
const MAX_MB = 50;
const TRIAL_MAX = 300;
const TRIAL_TEXT = "Xin chào, rất vui được đồng hành cùng bạn. Đây là giọng đọc vừa được clone, hãy nghe thử xem có giống không nhé.";

// Trang Clone giọng. run là bộ chạy việc nền dùng chung của web (hooks/use-job-runner).
export default function ClonePage({ busy, run, active, onAdded, onUse, status, count = 0 }) {
  const [sample, setSample] = useState(null); // { blob, url, title, seconds }
  const [start, setStart] = useState(0);
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [denoise, setDenoise] = useState(true);
  const [fast, setFast] = useState(true);
  const [trial, setTrial] = useState(TRIAL_TEXT);
  const [error, setError] = useState("");
  const [results, setResults] = useState([]);
  const audio = useRef();
  const box = useRef();

  const pace = fast ? FAST_PACE : 1;
  // Nhịp nhanh hơn thì cần đoạn mẫu dài hơn, sau đó nén về 8 giây.
  const span = Math.round(SAMPLE_SECONDS * pace * 10) / 10;

  const load = (blob, title, seconds) => {
    if (blob.size > MAX_MB * 1e6) return setError(`File lớn quá, tối đa ${MAX_MB} MB.`);
    setStart(0);
    setError("");
    setSample({ blob, title, seconds, url: URL.createObjectURL(blob) });
  };
  const recorder = useRecorder({ maxSeconds: span, onDone: (blob, s) => load(blob, "Đoạn vừa thu", s), onError: setError });

  const url = sample?.url;
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => {
    if (active) return;
    audio.current?.pause();
    box.current?.querySelectorAll(".clone-results audio").forEach((a) => a.pause());
    recorder.stop();
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  const setResult = (voice, patch) => setResults((old) => old.map((r) => (r.name === voice ? { ...r, ...patch } : r)));

  // Đọc câu nghe thử bằng giọng vừa clone, hiện kết quả trong khu bên dưới.
  const speakTrial = async (voice, text) => {
    try {
      const { job } = await postJson("/api/speak", { text, voice, trial: true });
      const done = await waitJob(job);
      setResult(voice, { status: "done", file: done.file });
    } catch (e) { setResult(voice, { status: "error", message: e.message }); }
  };

  const clone = () => {
    audio.current?.pause();
    const q = new URLSearchParams({ name: name.trim(), start, pace, denoise: denoise ? 1 : 0, consent: consent ? 1 : 0 });
    const text = trial.trim();
    run("Đang clone giọng…", () => api(`/api/voices?${q}`, { method: "POST", body: sample.blob }), async (job) => {
      setSample(null);
      setName("");
      setConsent(false);
      setResults((old) => [{ name: job.voice, status: text ? "loading" : "done" }, ...old.filter((r) => r.name !== job.voice)]);
      await onAdded(job.voice);
      if (text) speakTrial(job.voice, text);
      return null;
    });
  };

  const short = sample?.seconds != null && sample.seconds < MIN_SECONDS;

  return (
    <div className="clone-page" ref={box}>
      <h1>Clone giọng</h1>
      <p className="sub">Clone một giọng chỉ với đoạn ghi âm khoảng 10 giây, rõ tiếng.</p>

      <h3 className="label">Nhập giọng mẫu</h3>
      <SampleSource maxMb={MAX_MB} disabled={busy} recorder={recorder} recordSeconds={span} onFile={(f) => load(f, f.name)} />
      {error && <p className="error" role="alert">{error}</p>}

      <h3 className="label">Đoạn mẫu đã tải <span className="faint">{sample ? 1 : 0}/1</span></h3>
      {sample ? (
        <SampleCard ref={audio} sample={sample} start={start} span={span} minSeconds={MIN_SECONDS}
          onStart={setStart} onError={setError} onRemove={() => setSample(null)}
          onMeasured={(seconds) => setSample((s) => s && { ...s, seconds })} />
      ) : <SampleTips />}

      <h3 className="label">Cài đặt nâng cao <span className="faint">(Không bắt buộc)</span></h3>
      <div className="adv">
        <Toggle checked={denoise} onChange={setDenoise} label="Lọc tiếng ồn nền"
          tip="Bớt tiếng ồn trong đoạn mẫu. Đoạn mẫu đã sạch thì có thể tắt để giữ chi tiết giọng." />
        <Toggle checked={fast} onChange={(v) => { setFast(v); setStart(0); }} label="Đọc nhanh hơn"
          tip="Nói nhanh đoạn mẫu lên 1,3 lần trước khi clone, giọng đọc ra cũng nhanh theo. Giống giọng gốc kém đi một chút." />
      </div>

      <h3 className="label">Văn bản nghe thử</h3>
      <div className="preview-box">
        <textarea aria-label="Văn bản nghe thử" maxLength={TRIAL_MAX} value={trial} onChange={(e) => setTrial(e.target.value)}
          placeholder="Câu sẽ được đọc bằng giọng mới ngay sau khi clone" />
        <div className="row">
          <span className="faint">{trial.length} / {TRIAL_MAX} ký tự</span>
          <button className="icon-btn" aria-label="Xoá văn bản nghe thử" title="Xoá" disabled={!trial} onClick={() => setTrial("")}>{Icon.eraser}</button>
        </div>
      </div>

      <h3 className="label"><label htmlFor="name">Tên giọng</label></h3>
      <input id="name" type="text" maxLength={60} value={name} autoComplete="off"
        onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Giọng của tôi" />

      <label className="check consent">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        Tôi xác nhận đây là giọng của tôi, hoặc chủ giọng đã đồng ý cho tôi clone, và tôi sẽ không dùng giọng này để giả danh,
        lừa đảo hay gán cho ai lời họ không nói.
      </label>

      <div className="clone-foot">
        <span className="faint">Đã có {count} giọng</span>
        <button className="generate" disabled={busy || !sample || short || !name.trim() || !consent} onClick={clone}>
          {Icon.sparkle}Clone giọng
        </button>
      </div>
      {status}

      <CloneResults results={results} autoPlay={active} onUse={onUse} />
    </div>
  );
}
