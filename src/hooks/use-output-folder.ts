"use client";

import { useEffect, useState } from "react";
import type { Notice, OutputSettings } from "@/lib/types";
import { getSettings, openFolder, pickFolder, saveOutputDir } from "@/services/settings-api";

const SAVED = "Đã lưu. Từ giờ audio tạo ra sẽ được lưu vào thư mục này.";

/** Cài đặt thư mục lưu audio: nạp từ máy chủ khi mở trang, sửa nháp, chọn bằng hộp thoại, lưu. */
export function useOutputFolder() {
  const [saved, setSaved] = useState<OutputSettings | null>(null);
  const [draft, setDraftState] = useState("");
  const [busy, setBusy] = useState<"pick" | "save" | null>(null);
  const [message, setMessage] = useState<Notice | null>(null);

  const apply = (s: OutputSettings) => { setSaved(s); setDraftState(s.outputDir); };
  const fail = (e: unknown) => setMessage({ error: true, text: (e as Error).message });

  useEffect(() => { getSettings().then(apply, fail); }, []);

  const setDraft = (value: string) => { setDraftState(value); setMessage(null); };
  const changed = !!saved && !!draft.trim() && draft.trim() !== saved.outputDir;

  const pick = async () => {
    setBusy("pick");
    setMessage(null);
    try {
      const { path } = await pickFolder();
      if (path) setDraftState(path);
    } catch (e) {
      fail(e);
    }
    setBusy(null);
  };

  const save = async () => {
    if (!changed || busy) return;
    setBusy("save");
    try {
      apply(await saveOutputDir(draft));
      setMessage({ text: SAVED, error: false });
    } catch (e) {
      fail(e);
    }
    setBusy(null);
  };

  return {
    saved, draft, setDraft, busy, message, changed, pick, save,
    open: () => { openFolder().catch(fail); },
    resetToDefault: () => { if (saved) setDraft(saved.defaultOutputDir); },
  };
}
