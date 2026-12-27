"use client";

import { useRouter } from "next/navigation";
import { ROUTES } from "@/lib/constants";
import { VoiceBrowser } from "@/components/voices";
import { useAppStore } from "@/stores/app-store";
import { useVoiceStore } from "@/stores/voice-store";

// Trang Thư viện giọng: giọng có sẵn và giọng đã clone. Bấm Dùng thì về trang Đọc văn bản.
export default function LibraryPage() {
  const router = useRouter();
  const tab = useAppStore((s) => s.libraryTab);
  const setTab = useAppStore((s) => s.setLibraryTab);
  const setSelectedVoice = useVoiceStore((s) => s.setSelectedVoice);

  return (
    <>
      <div className="page-head"><h1>Thư viện giọng</h1></div>
      <div className="card library">
        <VoiceBrowser tab={tab} setTab={setTab} onAdd={() => router.push(ROUTES.CLONE)}
          onUse={(v) => { setSelectedVoice(v); router.push(ROUTES.SPEAK); }} />
      </div>
    </>
  );
}
