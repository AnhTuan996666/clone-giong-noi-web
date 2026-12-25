"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { KEYS } from "@/lib/client/storage";

/** Giọng đã clone, giọng có sẵn và giọng đang chọn (nhớ qua F5). */
export default function useVoices({ onError }) {
  const [voices, setVoices] = useState(null);
  const [presets, setPresets] = useState([]);
  const [selected, setSelectedState] = useState(null);

  const select = useCallback((v) => {
    setSelectedState(v);
    if (v) localStorage.setItem(KEYS.voice, v.id);
  }, []);

  /** Nạp lại danh sách. preferName: chọn giọng này nếu có (vd. giọng vừa clone). */
  const reload = useCallback(async (preferName) => {
    const [list, pre] = await Promise.all([api("/api/voices"), api("/api/presets").catch(() => [])]);
    const mine = list.map((v) => ({ ...v, preset: false }));
    setVoices(mine);
    setPresets(pre);
    setSelectedState((old) => {
      const saved = old?.id ?? localStorage.getItem(KEYS.voice);
      const pick = mine.find((v) => v.name === preferName)
        ?? [...mine, ...pre].find((v) => v.id === saved) ?? mine[0] ?? pre[0] ?? null;
      if (pick) localStorage.setItem(KEYS.voice, pick.id);
      return pick;
    });
  }, []);

  useEffect(() => {
    reload().catch((e) => { setVoices([]); onError(e.message); });
  }, [reload]); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = useCallback(async (voice) => {
    if (!confirm(`Xoá giọng “${voice.name}”? Không khôi phục lại được.`)) return;
    try {
      await api(`/api/voices/${voice.id}`, { method: "DELETE" });
      setSelectedState((s) => (s?.id === voice.id ? null : s));
      await reload();
    } catch (e) { onError(e.message); }
  }, [reload, onError]);

  return { voices, presets, selected, select, reload, remove };
}
