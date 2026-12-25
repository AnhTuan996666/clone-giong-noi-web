import Avatar from "../ui/avatar";
import { Icon } from "../ui/icons";

// Ảnh giọng, rê chuột vào hiện nút nghe thử.
export default function PreviewButton({ voice, state, onClick }) {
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
