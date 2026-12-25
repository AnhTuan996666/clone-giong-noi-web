import unittest

from tests.python import helpers  # noqa: F401
from clonegiong.text import MAX_PAUSE, split_text


class SplitText(unittest.TestCase):
    def test_paragraphs_get_longer_pause(self):
        self.assertEqual(split_text("Một.\nHai.", sentence=0.1, paragraph=0.3), [("Một.", 0.3), ("Hai.", 0.3)])

    def test_pause_tag_adds_seconds(self):
        parts = split_text("Một. <#1,5#> Hai.", paragraph=0.3)
        self.assertEqual(parts[0], ("Một.", 1.8))
        self.assertEqual(parts[1][0], "Hai.")

    def test_pause_is_capped(self):
        self.assertEqual(split_text("A <#99#>", paragraph=0)[0][1], MAX_PAUSE)

    def test_does_not_cut_after_abbreviation(self):
        text = "Tôi ở TP. HCM rất lâu. " * 20
        parts = split_text(text, limit=60)
        self.assertTrue(all(not p.endswith("TP.") for p, _ in parts))
        self.assertTrue(all(len(p) <= 60 for p, _ in parts))

    def test_empty_lines_are_skipped(self):
        self.assertEqual(split_text("\n  \n...\n"), [])


if __name__ == "__main__":
    unittest.main()
