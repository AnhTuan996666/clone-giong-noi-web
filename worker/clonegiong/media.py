"""Đọc, cắt và đổi định dạng file âm thanh."""
from pathlib import Path

import soundfile as sf

from .dsp import stretch
from .errors import CloneError

SAMPLE_SECONDS = 8
CONVERT_RATE = 48000


def open_audio(path, tmp_dir):
    """Trả về file mà soundfile đọc được. M4A, MP4, WebM... được đổi sang WAV tạm."""
    try:
        if sf.info(str(path)).frames > 0:
            return str(path)
    except sf.LibsndfileError:
        pass
    import av
    out = Path(tmp_dir) / "chuyen-doi.wav"
    out.parent.mkdir(parents=True, exist_ok=True)
    try:
        with av.open(str(path)) as src, sf.SoundFile(str(out), "w", CONVERT_RATE, 1, subtype="PCM_16") as dst:
            resampler = av.AudioResampler(format="s16", layout="mono", rate=CONVERT_RATE)
            for frame in src.decode(audio=0):
                for f in resampler.resample(frame):
                    dst.write(f.to_ndarray().reshape(-1))
            for f in resampler.resample(None):
                dst.write(f.to_ndarray().reshape(-1))
    except (av.FFmpegError, IndexError, ValueError) as e:
        raise CloneError("Không đọc được file này. Hãy thử file WAV, MP3 hoặc M4A khác.") from e
    return str(out)


def cut_sample(path, start, out, pace=1.0):
    """Cắt đoạn mẫu bắt đầu từ giây `start`, dài tối đa 8 giây sau khi đổi nhịp.

    pace > 1 lấy đoạn dài 8 × pace giây rồi nói nhanh lên cho vừa 8 giây (giữ cao độ):
    model bắt chước nhịp của đoạn mẫu, nên giọng clone cũng đọc nhanh hơn.
    """
    with sf.SoundFile(str(path)) as f:
        f.seek(min(int(start * f.samplerate), f.frames))
        data = f.read(int(SAMPLE_SECONDS * pace * f.samplerate), dtype="float32", always_2d=True).mean(axis=1)
        rate = f.samplerate
    if pace != 1 and data.size:
        data = stretch(data, rate, pace)
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out), data, rate)
    return str(out)


def to_mp3(wav, out=None, keep_wav=False):
    """Đổi WAV sang MP3 cùng tên (hoặc `out`), mặc định xoá WAV. Trả về đường dẫn MP3."""
    wav = Path(wav)
    out = Path(out) if out else wav.with_suffix(".mp3")
    with sf.SoundFile(str(wav)) as src, sf.SoundFile(str(out), "w", src.samplerate, 1, format="MP3") as dst:
        for block in src.blocks(48000):
            dst.write(block)
    if not keep_wav:
        wav.unlink(missing_ok=True)
    return out


def write_wav(path, y, rate):
    """Ghi WAV qua file tạm rồi đổi tên, để bên đọc không bao giờ thấy file ghi dở."""
    path = Path(path)
    tmp = path.with_suffix(".tmp")
    sf.write(str(tmp), y, rate, format="WAV", subtype="PCM_16")
    tmp.replace(path)
