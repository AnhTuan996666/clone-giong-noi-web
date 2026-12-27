"use client";

import { useRouter } from "next/navigation";
import { CLONE_LIMITS as L, ROUTES } from "@/lib/constants";
import { TaskStatus } from "@/components";
import { Icon, Toggle } from "@/components/ui";
import { useCloneForm } from "@/hooks/use-clone-form";
import { useCloneStore } from "@/stores/clone-store";
import { useVoiceStore } from "@/stores/voice-store";
import { CloneResults, SampleCard, SampleSource, SampleTips } from "./_components";

// Trang Clone giọng. Logic nằm trong hooks/use-clone-form, dữ liệu trong stores/clone-store.
export default function ClonePage() {
  const router = useRouter();
  const f = useCloneForm();
  const count = useVoiceStore((s) => s.voices?.length ?? 0);

  const use = (name: string) => {
    useVoiceStore.getState().setSelectedVoiceByName(name);
    router.push(ROUTES.SPEAK);
  };

  return (
    <div className="clone-page">
      <h1>Clone giọng</h1>
      <p className="sub">Clone một giọng chỉ với đoạn ghi âm khoảng 10 giây, rõ tiếng.</p>

      <h3 className="label">Nhập giọng mẫu</h3>
      <SampleSource maxMb={L.maxMb} disabled={f.busy} recorder={f.recorder} recordSeconds={f.span} onFile={f.loadFile} />
      {f.error && <p className="error" role="alert">{f.error}</p>}

      <h3 className="label">Đoạn mẫu đã tải <span className="faint">{f.sample ? 1 : 0}/1</span></h3>
      {f.sample ? (
        <SampleCard sample={f.sample} start={f.sampleStart} span={f.span} minSeconds={L.minSeconds} paused={f.busy}
          onStart={(start) => f.updateForm({ sampleStart: start })} onError={(error) => f.updateForm({ error })}
          onRemove={f.removeSample} onMeasured={f.setMeasured} />
      ) : <SampleTips />}

      <h3 className="label">Cài đặt nâng cao <span className="faint">(Không bắt buộc)</span></h3>
      <div className="adv">
        <Toggle checked={f.shouldDenoise} onChange={(denoise) => f.updateForm({ shouldDenoise: denoise })} label="Lọc tiếng ồn nền"
          tip="Bớt tiếng ồn trong đoạn mẫu. Đoạn mẫu đã sạch thì có thể tắt để giữ chi tiết giọng." />
        <Toggle checked={f.isFastPace} onChange={f.setFast} label="Đọc nhanh hơn"
          tip="Nói nhanh đoạn mẫu lên 1,3 lần trước khi clone, giọng đọc ra cũng nhanh theo. Giống giọng gốc kém đi một chút." />
      </div>

      <h3 className="label">Văn bản nghe thử</h3>
      <div className="preview-box">
        <textarea aria-label="Văn bản nghe thử" maxLength={L.trialMax} value={f.trialText} onChange={(e) => f.updateForm({ trialText: e.target.value })}
          placeholder="Câu sẽ được đọc bằng giọng mới ngay sau khi clone" />
        <div className="row">
          <span className="faint">{f.trialText.length} / {L.trialMax} ký tự</span>
          <button className="icon-btn" aria-label="Xoá văn bản nghe thử" title="Xoá" disabled={!f.trialText} onClick={() => f.updateForm({ trialText: "" })}>
            {Icon.eraser}
          </button>
        </div>
      </div>

      <h3 className="label"><label htmlFor="name">Tên giọng</label></h3>
      <input id="name" type="text" maxLength={L.nameMax} value={f.voiceName} autoComplete="off"
        onChange={(e) => f.updateForm({ voiceName: e.target.value })} placeholder="Ví dụ: Giọng của tôi" />

      <label className="check consent">
        <input type="checkbox" checked={f.hasConsent} onChange={(e) => f.updateForm({ hasConsent: e.target.checked })} />
        Tôi xác nhận đây là giọng của tôi, hoặc chủ giọng đã đồng ý cho tôi clone, và tôi sẽ không dùng giọng này để giả danh,
        lừa đảo hay gán cho ai lời họ không nói.
      </label>

      <div className="clone-foot">
        <span className="faint">Đã có {count} giọng</span>
        <button className="generate" disabled={!f.canClone} onClick={f.clone}>
          {Icon.sparkle}Clone giọng
        </button>
      </div>
      <TaskStatus />

      <CloneResults results={f.results} onUse={use}
        onHeard={(name) => useCloneStore.getState().updateResult(name, { hasAutoPlayed: true })} />
    </div>
  );
}
