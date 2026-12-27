"use client";

import { useEffect, useState } from "react";
import type { Notice, OutputSettings } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { getSettings, openFolder, pickFolder, saveOutputDir } from "@/services/settings-api";

const SAVED = "Đã lưu. Từ giờ audio tạo ra sẽ được lưu vào thư mục này.";

/** Cài đặt thư mục lưu audio: nạp từ máy chủ khi mở trang, sửa nháp, chọn bằng hộp thoại, lưu. */
export function useOutputFolder() {
  const [saved, setSaved] = useState<OutputSettings | null>(null);
  const [draft, setDraftState] = useState("");
  const [busy, setBusy] = useState<"pick" | "save" | null>(null);
  const [message, setMessage] = useState<Notice | null>(null);

  const apply = (s: OutputSettings) => { setSaved(s); setDraftState(s.outputDir); };
  const fail = (e: unknown) => setMessage({ error: true, text: errorMessage(e) });

  useEffect(() => { getSettings().then(apply, fail); }, []);

  const setDraft = (value: string) => { setDraftState(value); setMessage(null); };
  const changed = !!saved && !!draft.trim() && draft.trim() !== saved.outputDir;

  /** Chạy một thao tác, trong lúc đó khoá các nút; lỗi thì hiện dưới ô đường dẫn. */
  const busyWith = async (kind: "pick" | "save", work: () => Promise<void>) => {
    setBusy(kind);
    setMessage(null);
    await work().catch(fail);
    setBusy(null);
  };

  const pick = () => busyWith("pick", async () => {
    const { path } = await pickFolder();
    if (path) setDraftState(path);
  });

  const save = () => {
    if (!changed || busy) return;
    return busyWith("save", async () => {
      apply(await saveOutputDir(draft));
      setMessage({ text: SAVED, error: false });
    });
  };

  return {
    saved, draft, setDraft, busy, message, changed, pick, save,
    open: () => { openFolder().catch(fail); },
    resetToDefault: () => { if (saved) setDraft(saved.defaultOutputDir); },
  };
}
