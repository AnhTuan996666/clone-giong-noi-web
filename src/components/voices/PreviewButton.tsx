import type { Voice } from "@/lib/types";
import type { PreviewState } from "@/hooks/use-voice-preview";
import { Avatar, Icon } from "../ui";

interface PreviewButtonProps {
  voice: Voice;
  state: PreviewState;
  onClick: () => void;
}

// Ảnh giọng, rê chuột vào hiện nút nghe thử.
export function PreviewButton({ voice, state, onClick }: PreviewButtonProps) {
  const mine = state.id === voice.id ? state.status : null;
  const label = mine === "loading" ? "Đang chuẩn bị bản nghe thử" : mine === "playing" ? "Dừng nghe" : `Nghe thử giọng ${voice.name}`;
  return (
    <button className={`preview-btn ${mine ?? ""}`} onClick={onClick} aria-label={label}
      title={mine === "loading" ? "Lần đầu cần đọc câu mẫu, chờ vài giây…" : mine === "error" ? state.message : label}>
      <Avatar name={voice.name} size="lg" />
      <span className="preview-icon" aria-hidden="true">
        {mine === "loading" ? <span className="spinner" /> : mine === "playing" ? Icon.pause : Icon.play}
      </span>
    </button>
  );
}
