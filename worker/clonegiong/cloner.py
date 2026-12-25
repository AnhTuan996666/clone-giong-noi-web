"""Lưu giọng đã clone và đọc văn bản bằng giọng đó (hoặc giọng mẫu có sẵn)."""
import hashlib
import json
import threading
from datetime import datetime
from pathlib import Path

import numpy as np
import soundfile as sf

from .compat import support_tokenizers_1
from .dsp import adjust, mono, silence, tighten
from .errors import Cancelled, CloneError
from .text import split_text

MIN_SECONDS = 3.0
MAX_GAP = 0.25  # khoảng lặng dài nhất được giữ giữa hai câu trong một đoạn


def voice_id(name):
    """Mã file của giọng. Dùng mã băm nên tên có dấu hay ký tự lạ đều an toàn.."""
    return hashlib.sha256(name.strip().encode()).hexdigest()[:16]


class VoiceCloner:
    def __init__(self, voices_dir, outputs_dir, precision="fp32", engine=None):
        self.voices_dir = Path(voices_dir)
        self.outputs_dir = Path(outputs_dir)
        self.precision = precision
        self._engine = engine
        self._lock = threading.Lock()

    @property
    def engine(self):
        # Nạp trễ: chưa đọc hay clone thì chưa cần tải model.
        if self._engine is None:
            support_tokenizers_1()
            from vieneu import Vieneu
            self._engine = Vieneu(precision=self.precision, backend="onnx", device="cpu")
        return self._engine

    # ---------- Kho giọng ----------

    def voice_path(self, name):
        if not (name or "").strip():
            raise CloneError("Chưa đặt tên giọng.")
        return self.voices_dir / f"{voice_id(name)}.json"

    def _read(self, name):
        path = self.voice_path(name)
        if not path.exists():
            raise CloneError(f"Không có giọng '{name}'. Hãy clone giọng trước.")
        return path, json.loads(path.read_text("utf-8"))

    def _write(self, path, data):
        self.voices_dir.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data, ensure_ascii=False), "utf-8")

    def add_voice(self, name, audio_path, consent=False, denoise=True):
        """Clone giọng từ file mẫu rồi lưu lại để dùng nhiều lần. Trả về tên giọng."""
        path = self.voice_path(name)
        name = name.strip()
        if not consent:
            raise CloneError("Cần xác nhận đây là giọng của bạn, hoặc chủ giọng đã đồng ý.")
        if path.exists():
            raise CloneError(f"Đã có giọng '{name}'. Hãy xoá trước hoặc đặt tên khác.")
        if not audio_path or not Path(audio_path).is_file():
            raise CloneError("Không tìm thấy file ghi âm mẫu.")
        try:
            seconds = sf.info(str(audio_path)).duration
        except sf.LibsndfileError as e:
            raise CloneError("Không đọc được file. Hãy đổi sang WAV, MP3 hoặc FLAC.") from e
        if seconds < MIN_SECONDS:
            raise CloneError(f"File mẫu dài {seconds:.1f} giây, cần ít nhất {MIN_SECONDS:.0f} giây.")

        with self._lock:
            emb, codes = self.engine.encode_reference(str(audio_path), denoise=denoise)
        self._write(path, {
            "name": name,
            "consent_at": datetime.now().astimezone().isoformat(timespec="seconds"),
            "speaker_emb": np.asarray(emb, dtype=float).tolist(),
            "codes": None if codes is None else np.asarray(codes, dtype=int).tolist(),
        })
        return name

    def add_trial(self, name, stem):
        """Ghi lại bản đọc thử của giọng, để khi xoá giọng thì xoá luôn bản này."""
        path, data = self._read(name)
        data["trials"] = [*data.get("trials", []), stem]
        self._write(path, data)

    def _voice(self, name, preset):
        if preset:
            if self.engine.resolve_voice_name(name) is None:
                raise CloneError(f"Không có giọng mẫu '{name}'.")
            return name
        _, data = self._read(name)
        return {
            "speaker_emb": np.asarray(data["speaker_emb"], dtype=np.float32),
            "codes": None if data["codes"] is None else np.asarray(data["codes"], dtype=np.int64),
        }

    # ---------- Đọc văn bản ----------

    def new_output(self, folder=None):
        """Đường dẫn WAV cho một bản đọc mới, tên theo thời gian: 20261226-015217-595798.wav."""
        return Path(folder or self.outputs_dir) / f"{datetime.now():%Y%m%d-%H%M%S-%f}.wav"

    def speak(self, text, name, output=None, *, preset=False, speed=1.0, pitch=0.0, volume=1.0,
              trim=True, pause=0.15, progress=None, on_part=None, cancelled=lambda: False):
        """Đọc văn bản, trả về đường dẫn file WAV.

        progress(xong, tổng) được gọi sau mỗi đoạn. on_part(thứ tự, âm thanh, tần số) nhận từng đoạn
        đã chỉnh xong (kèm khoảng nghỉ phía sau) để phát ngay trong lúc đang tạo.
        """
        parts = split_text(text or "", sentence=pause, paragraph=pause + 0.2)
        if not parts:
            raise CloneError("Chưa nhập văn bản.")
        voice = self._voice(name, preset)
        out = Path(output) if output else self.new_output()
        out.parent.mkdir(parents=True, exist_ok=True)
        tmp = out.with_name(out.name + ".part")
        try:
            # Ghi dần ra file để văn bản dài không chiếm hết RAM.
            with self._lock:
                rate = self.engine.sample_rate
                with sf.SoundFile(str(tmp), "w", rate, 1, format="WAV", subtype="PCM_16") as f:
                    for i, (part, gap) in enumerate(parts):
                        if cancelled():
                            raise Cancelled
                        wav = self.engine.infer(part, voice=voice)
                        wav = tighten(wav, rate, max_gap=MAX_GAP) if trim else mono(wav)
                        # Chỉnh từng đoạn ngay để đoạn nào xong là phát được đoạn đó.
                        chunk = adjust(wav, rate, speed, pitch, volume)
                        if i < len(parts) - 1:
                            chunk = np.concatenate([chunk, silence(gap, rate)])
                        f.write(chunk)
                        if on_part:
                            on_part(i, chunk, rate)
                        if progress:
                            progress(i + 1, len(parts))
            tmp.replace(out)
        finally:
            tmp.unlink(missing_ok=True)
        return out
