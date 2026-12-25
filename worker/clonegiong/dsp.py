"""Xử lý tín hiệu: bỏ khoảng lặng, đổi tốc độ, cao độ, âm lượng."""
import librosa.effects  # nạp ở luồng chính: nạp lần đầu trong luồng phụ sau onnxruntime có thể treo trên Windows
import numpy as np
import scipy.signal  # noqa: F401  (librosa dùng tới, xem dòng trên)


def mono(y):
    return np.asarray(y, dtype=np.float32).reshape(-1)


def tighten(y, rate, max_gap=0.3, pad=0.04, top_db=40):
    """Bỏ lặng ở đầu và cuối, rút mọi khoảng lặng giữa câu dài hơn max_gap giây về max_gap.

    Giọng clone hay bắt chước chỗ ngừng của đoạn mẫu nên có khi ngừng vài giây giữa câu.
    """
    y = mono(y)
    if not y.size or not np.any(y):
        return y
    spans = librosa.effects.split(y, top_db=top_db, frame_length=1024, hop_length=256)
    if not len(spans):
        return y
    p = int(pad * rate)
    # Giữ thêm một chút quanh tiếng nói để không cụt phụ âm đầu và cuối.
    spans = [(max(0, a - p), min(len(y), b + p)) for a, b in spans]
    out, last = [], None
    for a, b in spans:
        if last is not None:
            if a <= last:  # hai đoạn chồng nhau sau khi thêm pad
                a = last
            else:
                out.append(y[last:min(a, last + int(max_gap * rate))])
        out.append(y[a:b])
        last = b
    return np.concatenate(out)


def stretch(y, rate, speed):
    """Đổi tốc độ nói mà giữ cao độ, dùng WSOLA: ít méo với giọng nói hơn phase vocoder."""
    from audiotsm import wsola
    from audiotsm.io.array import ArrayReader, ArrayWriter
    out = ArrayWriter(1)
    wsola(1, speed=speed, frame_length=int(rate * 0.04), synthesis_hop=int(rate * 0.02)).run(
        ArrayReader(mono(y).reshape(1, -1)), out)
    return mono(out.data)


def adjust(y, rate, speed=1.0, pitch=0.0, volume=1.0):
    """Đổi tốc độ (lần), cao độ (nửa cung) và âm lượng (lần) của một đoạn âm thanh."""
    y = mono(y)
    if speed == 1 and pitch == 0 and volume == 1:
        return y
    if pitch != 0:
        y = librosa.effects.pitch_shift(y, sr=rate, n_steps=pitch)
    if speed != 1:
        y = stretch(y, rate, speed)
    return np.clip(y * volume, -1.0, 1.0).astype(np.float32)


def silence(seconds, rate):
    return np.zeros(int(seconds * rate), dtype=np.float32)
