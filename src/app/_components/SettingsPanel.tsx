"use client";

import type { CSSProperties } from "react";
import type { SpeakSettings } from "@/lib/types";
import { SPEAK_LIMITS } from "@/lib/constants";
import { Avatar, Icon } from "@/components/ui";
import { voiceTags } from "@/lib/voice-meta";
import { selectHasChangedSettings, useEditorStore } from "@/stores/editor-store";
import { usePick } from "@/hooks/use-pick";
import { selectCurrentVoice, useVoiceStore } from "@/stores/voice-store";

const SLIDERS: { key: keyof SpeakSettings; label: string; step: number; unit: string }[] = [
  { key: "speed", label: "Tốc độ", step: 0.05, unit: "×" },
  { key: "pitch", label: "Cao độ", step: 1, unit: "" },
  { key: "volume", label: "Âm lượng", step: 0.05, unit: "×" },
];

interface SettingsPanelProps {
  hidden: boolean;
  onPickVoice: () => void;
}

// Tab Cài đặt: giọng đang dùng và các thanh trượt.
export function SettingsPanel({ hidden, onPickVoice }: SettingsPanelProps) {
  const { settings, setSetting, resetSettings } = usePick(useEditorStore, "settings", "setSetting", "resetSettings");
  const changed = useEditorStore(selectHasChangedSettings);
  const voice = useVoiceStore(selectCurrentVoice);
  const presetCount = useVoiceStore((s) => s.presets.length);

  return (
    <div className="settings" hidden={hidden}>
      <div className="set-head">
        <h3>Giọng</h3>
        <button className="link" disabled={!changed} onClick={resetSettings}>↺ Đặt lại</button>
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
      {SLIDERS.map((s) => {
        const { min, max } = SPEAK_LIMITS[s.key];
        const value = settings[s.key];
        return (
          <div className="slider" key={s.key}>
            <div className="set-head">
              <label htmlFor={s.key}>{s.label}</label>
              <output htmlFor={s.key}>{s.key === "pitch" && value > 0 ? "+" : ""}{value}{s.unit}</output>
            </div>
            <input id={s.key} type="range" min={min} max={max} step={s.step} value={value}
              style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
              onChange={(e) => setSetting(s.key, Number(e.target.value))} />
          </div>
        );
      })}
    </div>
  );
}
