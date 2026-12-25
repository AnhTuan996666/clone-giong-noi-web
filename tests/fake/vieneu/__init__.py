"""Model giả để chạy thử và test mà không cần tải model thật."""
import time

import numpy as np


class Vieneu:
    sample_rate = 48000
    _preset_voices = {"Giọng Mẫu": {}}

    def __init__(self, **kw):
        print("dòng này không được lẫn vào giao thức")

    def encode_reference(self, path, denoise=True):
        time.sleep(0.05)
        return np.ones(4), np.ones((5, 2))

    def resolve_voice_name(self, name):
        return name or None  # nhận mọi giọng có sẵn để thử giao diện với CLONE_FAKE_MODEL=1

    def infer(self, text, voice):
        # 0,5 giây tiếng, 1 giây lặng, 0,5 giây tiếng: để thử việc rút khoảng lặng.
        t = np.arange(self.sample_rate // 2)
        tone = (np.sin(t * 0.05) * 0.3).astype("f4")
        return np.concatenate([tone, np.zeros(self.sample_rate, "f4"), tone])
