"""Các việc Node.js gửi sang: clone, speak, preview. Mỗi hàm nhận (mã việc, tham số) và trả về kết quả."""
import shutil
import time
from pathlib import Path

from .media import cut_sample, open_audio, to_mp3, write_wav

PARTS_KEEP = 30 * 60  # giữ các đoạn phát trực tiếp 30 phút để trình phát còn đọc được
STALE_AFTER = 60 * 60  # file tạm bỏ dở quá 1 giờ (do web bị tắt giữa chừng) thì xoá
PREVIEW_TEXT = "Xin chào, đây là giọng đọc mẫu. Bạn có thể dùng giọng này để đọc văn bản của mình."


class Jobs:
    def __init__(self, cloner, paths, report, is_cancelled):
        self.cloner = cloner
        self.paths = paths
        self.report = report  # report(mã việc, loại, **dữ liệu): gửi tiến độ về Node.js
        self.is_cancelled = is_cancelled

    def handler(self, cmd):
        return {"clone": self.clone, "speak": self.speak, "preview": self.preview}[cmd]

    def _cancelled(self, job):
        return lambda: self.is_cancelled(job)

    def clone(self, job, m):
        work = self.paths.tmp / job
        try:
            wav = open_audio(m["file"], work)
            sample = cut_sample(wav, m["start"], work / "mau.wav", pace=float(m.get("pace", 1)))
            name = self.cloner.add_voice(m["name"], sample, m["consent"], denoise=bool(m.get("denoise", True)))
            return {"voice": name}
        finally:
            shutil.rmtree(work, ignore_errors=True)
            Path(m["file"]).unlink(missing_ok=True)

    def speak(self, job, m):
        parts = self.paths.parts(job)
        parts.mkdir(parents=True, exist_ok=True)
        self._clean_parts(keep=parts)
        preset = bool(m.get("preset"))
        # output_dir: thư mục lưu audio chọn trong trang Cài đặt của web.
        out = self.cloner.new_output(m.get("output_dir"))
        _remove_stale(out.parent.glob("*.wav.part"))
        wav = self.cloner.speak(
            m["text"], m["voice"], out, preset=preset,
            speed=float(m.get("speed", 1)), pitch=float(m.get("pitch", 0)), volume=float(m.get("volume", 1)),
            trim=bool(m.get("trim", True)), pause=float(m.get("pause", 0.15)),
            progress=lambda done, total: self.report(job, "progress", step=done, total=total),
            on_part=lambda i, chunk, rate: write_wav(parts / f"{i}.wav", chunk, rate),
            cancelled=self._cancelled(job),
        )
        mp3 = to_mp3(wav)  # chỉ giữ MP3: giao diện phát và tải đều dùng MP3
        if m.get("trial") and not preset:
            self.cloner.add_trial(m["voice"], mp3.stem)
        self.paths.model_ready.touch()
        return {"file": mp3.stem}

    def preview(self, job, m):
        """Đọc một câu mẫu để nghe thử giọng, lưu vào data/nghe-thu/<key>.mp3."""
        out = self.paths.previews / f"{m['key']}.wav"
        to_mp3(self.cloner.speak(PREVIEW_TEXT, m["voice"], out, preset=bool(m.get("preset")),
                                 cancelled=self._cancelled(job)))
        self.paths.model_ready.touch()
        return {"file": m["key"]}

    def _clean_parts(self, keep):
        for old in self.paths.tmp.glob("doan-*"):
            if old != keep and time.time() - old.stat().st_mtime > PARTS_KEEP:
                shutil.rmtree(old, ignore_errors=True)
        # Thư mục làm việc của clone và file tải lên còn sót khi web bị tắt giữa chừng.
        _remove_stale(x for x in self.paths.tmp.iterdir() if not x.name.startswith("doan-"))


def _remove_stale(items):
    for x in items:
        try:
            if time.time() - x.stat().st_mtime > STALE_AFTER:
                shutil.rmtree(x, ignore_errors=True) if x.is_dir() else x.unlink(missing_ok=True)
        except OSError:
            pass


def explain(e, paths):
    """Đổi lỗi kỹ thuật thành câu người dùng hiểu được."""
    chain, x = [], e
    while x and x not in chain:
        chain.append(x)
        x = x.__cause__ or x.__context__
    names = " ".join(type(x).__name__ + str(x) for x in chain)
    if any(getattr(x, "errno", None) == 28 for x in chain):
        return "Ổ đĩa đã đầy. Hãy dọn bớt rồi thử lại."
    if isinstance(e, MemoryError):
        return "Máy hết RAM. Hãy đóng bớt chương trình rồi thử lại."
    if any(k in names for k in ("LocalEntryNotFound", "OfflineMode")) and paths.model_ready.exists():
        paths.model_ready.unlink()
        return "Thiếu file model. Hãy tắt web, bật mạng rồi chạy lại để tải bù."
    if any(k in names for k in ("Connect", "Timeout", "LocalEntryNotFound", "HfHub", "Network", "Proxy")):
        return "Không tải được model từ huggingface.co. Hãy kiểm tra mạng rồi bấm lại, phần đã tải sẽ được giữ."
    return f"Có lỗi: {e}. Chi tiết nằm trong data/nhat-ky.txt"
