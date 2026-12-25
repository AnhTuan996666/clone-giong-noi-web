"""Tải sẵn model khi cài đặt (npm run setup), để lần đầu mở web không phải chờ tải.

Chạy: python worker/download_model.py <thư mục data>
"""
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from clonegiong import config  # noqa: E402

paths = config.setup(sys.argv[1])
if paths.model_ready.exists():
    print("Model đã có sẵn, bỏ qua bước tải.")
    sys.exit(0)

from clonegiong.cloner import VoiceCloner  # noqa: E402

print("Đang tải model VieNeu-TTS (khoảng vài trăm MB, chỉ tải một lần)…", flush=True)
cloner = VoiceCloner(paths.voices, paths.outputs)
# Đọc thử một câu bằng giọng có sẵn để chắc mọi phần của model đều đã tải về và chạy được.
preset = next(iter(cloner.engine._preset_voices))
with tempfile.TemporaryDirectory() as tmp:
    out = cloner.speak("Xin chào.", preset, Path(tmp) / "thu.wav", preset=True)
    if not out.exists() or out.stat().st_size == 0:
        sys.exit("Đọc thử không ra âm thanh.")
paths.data.mkdir(parents=True, exist_ok=True)
paths.model_ready.touch()
print("Đã tải xong model.")
