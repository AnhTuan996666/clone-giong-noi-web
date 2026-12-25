import Avatar from "../ui/avatar";
import { Icon } from "../ui/icons";
import { voiceTags } from "../voices/voice-meta";

export const DEFAULT_SETTINGS = { speed: 1, pitch: 0, volume: 1 };
const SLIDERS = [
  { key: "speed", label: "Tốc độ", min: 0.5, max: 2, step: 0.05, unit: "×" },
  { key: "pitch", label: "Cao độ", min: -12, max: 12, step: 1, unit: "" },
  { key: "volume", label: "Âm lượng", min: 0, max: 2, step: 0.05, unit: "×" },
];

/** Chỉ lấy các cài đặt còn trên giao diện, bỏ giá trị cũ đã lưu như pause, trim. */
export const readSettings = (saved) =>
  Object.fromEntries(Object.keys(DEFAULT_SETTINGS).map((k) => [k, saved?.[k] ?? DEFAULT_SETTINGS[k]]));

// Tab Cài đặt: giọng đang dùng và các thanh trượt.
export default function SettingsPanel({ hidden, voice, presetCount, settings, onChange, onPickVoice }) {
  const changed = Object.keys(DEFAULT_SETTINGS).some((k) => settings[k] !== DEFAULT_SETTINGS[k]);
  return (
    <div className="settings" hidden={hidden}>
      <div className="set-head">
        <h3>Giọng</h3>
        <button className="link" disabled={!changed} onClick={() => onChange(DEFAULT_SETTINGS)}>↺ Đặt lại</button>
      </div>
      <button className="voice-card" onClick={onPickVoice}>
        {voice ? <Avatar name={voice.name} size="lg" /> : <span className="avatar lg empty-av">?</span>}
        <span className="voice-info">
          <b>{voice?.name ?? "Chọn một giọng"}</b>
          <span className="tags">
            {voice ? voiceTags(voice).map((t) => <span key={t}>{t}</span>) : <span>Thư viện có {presetCount} giọng</span>}
          </span>
        </span>
        <span className="swap">{Icon.swap}</span>
      </button>
      <hr />
      {SLIDERS.map((s) => (
        <div className="slider" key={s.key}>
          <div className="set-head">
            <label htmlFor={s.key}>{s.label}</label>
            <output htmlFor={s.key}>{s.key === "pitch" && settings.pitch > 0 ? "+" : ""}{settings[s.key]}{s.unit}</output>
          </div>
          <input id={s.key} type="range" min={s.min} max={s.max} step={s.step} value={settings[s.key]}
            style={{ "--fill": `${((settings[s.key] - s.min) / (s.max - s.min)) * 100}%` }}
            onChange={(e) => onChange({ ...settings, [s.key]: Number(e.target.value) })} />
        </div>
      ))}
    </div>
  );
}
