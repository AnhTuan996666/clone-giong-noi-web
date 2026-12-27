"""Đường dẫn trong thư mục data và cài đặt cho Hugging Face.

Tên thư mục phải khớp với src/lib/server/paths.ts bên Node.js.
Gọi setup() trước khi nạp vieneu để model được lưu vào data/model.
"""
import os
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Paths:
    data: Path

    @property
    def voices(self):
        return self.data / "voices"

    @property
    def outputs(self):
        return self.data / "outputs"

    @property
    def previews(self):
        return self.data / "nghe-thu"

    @property
    def tmp(self):
        return self.data / "tam"

    @property
    def model(self):
        return self.data / "model"

    @property
    def model_ready(self):
        """Có file này là model đã tải đủ, chạy không cần mạng."""
        return self.data / "model-da-tai"

    def parts(self, job):
        """Các đoạn đọc xong của một lần tạo, để phát trực tiếp."""
        return self.tmp / f"doan-{job}"


def setup(data):
    paths = Paths(Path(data).resolve())
    os.environ.update(HF_HOME=str(paths.model), HF_HUB_DISABLE_XET="1", HF_HUB_DISABLE_TELEMETRY="1",
                      HF_HUB_DISABLE_SYMLINKS_WARNING="1")
    if paths.model_ready.exists():
        os.environ["HF_HUB_OFFLINE"] = "1"  # đã có đủ model thì không cần mạng nữa
    return paths
