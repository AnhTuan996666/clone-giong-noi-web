"""Chạy các việc clone, speak, preview từ đầu đến cuối với model giả."""
import json
import tempfile
import unittest
from pathlib import Path

import numpy as np
import soundfile as sf

from tests.python import helpers  # noqa: F401
from clonegiong import config
from clonegiong.cloner import VoiceCloner, voice_id
from clonegiong.errors import Cancelled, CloneError
from clonegiong.jobs import Jobs


class JobsTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.paths = config.Paths(Path(self.tmp.name))
        self.events, self.cancelled = [], set()
        cloner = VoiceCloner(self.paths.voices, self.paths.outputs)
        self.jobs = Jobs(cloner, self.paths, report=lambda *a, **k: self.events.append((a, k)),
                         is_cancelled=lambda job: job in self.cancelled)

    def tearDown(self):
        self.tmp.cleanup()

    def upload(self, seconds=5):
        f = Path(self.tmp.name) / "mau.tai-len"
        sf.write(str(f), np.sin(np.arange(seconds * 48000) * 0.05).astype("f4") * 0.3, 48000, format="WAV")
        return str(f)

    def clone(self, name="Giọng Thử", **kw):
        return self.jobs.clone("j1", {"file": self.upload(**kw), "name": name, "start": 0, "consent": True})

    def test_clone_saves_voice_and_cleans_up(self):
        upload = self.upload()
        self.assertEqual(self.jobs.clone("j1", {"file": upload, "name": " Giọng Thử ", "start": 0, "consent": True}),
                         {"voice": "Giọng Thử"})
        saved = json.loads((self.paths.voices / f"{voice_id('Giọng Thử')}.json").read_text("utf-8"))
        self.assertEqual(saved["name"], "Giọng Thử")
        self.assertFalse(Path(upload).exists())
        self.assertFalse((self.paths.tmp / "j1").exists())

    def test_clone_rejects_short_sample_and_duplicate(self):
        with self.assertRaises(CloneError):
            self.clone(seconds=2)
        self.clone()
        with self.assertRaises(CloneError):
            self.clone()

    def test_speak_writes_mp3_parts_and_trial(self):
        self.clone()
        r = self.jobs.speak("j2", {"text": "Câu một.\nCâu hai.", "voice": "Giọng Thử", "trial": True})
        self.assertTrue((self.paths.outputs / f"{r['file']}.mp3").exists())
        self.assertEqual(list(self.paths.outputs.glob("*.wav")), [])
        self.assertEqual(sorted(p.name for p in self.paths.parts("j2").iterdir()), ["0.wav", "1.wav"])
        self.assertEqual([k for _, k in self.events], [{"step": 1, "total": 2}, {"step": 2, "total": 2}])
        saved = json.loads(next(self.paths.voices.glob("*.json")).read_text("utf-8"))
        self.assertEqual(saved["trials"], [r["file"]])
        self.assertTrue(self.paths.model_ready.exists())

    def test_speak_saves_into_chosen_folder(self):
        folder = Path(self.tmp.name) / "Thư mục của tôi"
        r = self.jobs.speak("j7", {"text": "Xin chào.", "voice": "Giọng Mẫu", "preset": True, "output_dir": str(folder)})
        self.assertTrue((folder / f"{r['file']}.mp3").exists())
        self.assertFalse(self.paths.outputs.exists())

    def test_speak_removes_files_left_by_a_killed_web(self):
        import os, time
        self.paths.outputs.mkdir(parents=True)
        self.paths.tmp.mkdir(parents=True, exist_ok=True)
        old_part, new_part = self.paths.outputs / "1.wav.part", self.paths.outputs / "2.wav.part"
        old_work, old_upload = self.paths.tmp / "viec-cu", self.paths.tmp / "x.tai-len"
        for f in (old_part, new_part, old_upload):
            f.write_bytes(b"x")
        old_work.mkdir()
        hour_ago = time.time() - 2 * 3600
        for f in (old_part, old_work, old_upload):
            os.utime(f, (hour_ago, hour_ago))
        self.jobs.speak("j8", {"text": "Xin chào.", "voice": "Giọng Mẫu", "preset": True})
        self.assertEqual([f.exists() for f in (old_part, old_work, old_upload)], [False, False, False])
        self.assertTrue(new_part.exists())  # có thể là việc khác đang ghi dở

    def test_speak_preset_and_unknown_voice(self):
        self.assertIn("file", self.jobs.speak("j3", {"text": "Xin chào.", "voice": "Giọng Mẫu", "preset": True}))
        with self.assertRaises(CloneError):
            self.jobs.speak("j4", {"text": "Xin chào.", "voice": "Không Có"})

    def test_speak_can_be_cancelled(self):
        self.cancelled.add("j5")
        with self.assertRaises(Cancelled):
            self.jobs.speak("j5", {"text": "Xin chào.", "voice": "Giọng Mẫu", "preset": True})
        self.assertEqual(list(self.paths.outputs.glob("*")), [])

    def test_preview_writes_mp3_only(self):
        self.assertEqual(self.jobs.preview("j6", {"voice": "Giọng Mẫu", "preset": True, "key": "abc"}), {"file": "abc"})
        self.assertEqual([p.name for p in self.paths.previews.iterdir()], ["abc.mp3"])


if __name__ == "__main__":
    unittest.main()
