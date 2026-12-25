import unittest

import numpy as np

from tests.python import helpers  # noqa: F401
from clonegiong.dsp import adjust, tighten

RATE = 16000


def tone(seconds):
    return (np.sin(np.arange(int(seconds * RATE)) * 0.1) * 0.3).astype("f4")


class Dsp(unittest.TestCase):
    def test_tighten_shortens_long_gaps(self):
        y = np.concatenate([tone(0.5), np.zeros(2 * RATE, "f4"), tone(0.5)])
        out = tighten(y, RATE, max_gap=0.3)
        self.assertLess(len(out) / RATE, 1.5)
        self.assertGreater(len(out) / RATE, 1.0)

    def test_tighten_keeps_silence_only_input(self):
        y = np.zeros(RATE, "f4")
        self.assertEqual(len(tighten(y, RATE)), RATE)

    def test_adjust_speed_changes_length(self):
        out = adjust(tone(2), RATE, speed=2)
        self.assertAlmostEqual(len(out) / RATE, 1.0, delta=0.1)

    def test_adjust_volume_is_clipped(self):
        self.assertLessEqual(np.abs(adjust(tone(0.2), RATE, volume=10)).max(), 1.0)

    def test_adjust_noop_returns_same_samples(self):
        y = tone(0.2)
        np.testing.assert_array_equal(adjust(y, RATE), y)


if __name__ == "__main__":
    unittest.main()
