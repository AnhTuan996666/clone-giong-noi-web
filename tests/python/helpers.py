"""Cho test nạp được worker/ và model giả trong tests/fake."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
for p in (ROOT / "tests" / "fake", ROOT / "worker"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))
