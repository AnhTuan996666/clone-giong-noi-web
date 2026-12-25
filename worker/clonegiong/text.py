"""Chia văn bản thành các đoạn ngắn để model đọc."""
import re

PAUSE = re.compile(r"<#\s*(\d+(?:[.,]\d+)?)\s*#>")
MAX_PAUSE = 10.0
# Chỉ cắt sau chữ thường để không cắt nhầm "TP. HCM" hay "1. Mở đầu".
SENTENCE_END = re.compile(r"(?<=[^\W\dA-ZĐ][.!?…])\s+")


def split_text(text, limit=240, sentence=0.2, paragraph=0.45):
    """Trả về [(đoạn, số giây nghỉ phía sau)].

    sentence là số giây nghỉ giữa hai đoạn trong cùng đoạn văn, paragraph là nghỉ khi xuống dòng.
    Dấu <#1.5#> trong văn bản là nghỉ thêm 1,5 giây ở chỗ đó.
    """
    parts = []
    for i, piece in enumerate(PAUSE.split(text)):
        if i % 2:  # số giây nằm giữa <# #>
            if parts:
                seconds = min(float(piece.replace(",", ".")), MAX_PAUSE)
                parts[-1] = (parts[-1][0], parts[-1][1] + seconds)
            continue
        for para in (x.strip() for x in piece.splitlines()):
            if not re.search(r"\w", para):
                continue
            group = ""
            for sent in SENTENCE_END.split(para):
                if group and len(group) + len(sent) + 1 > limit:
                    parts.append((group, sentence))
                    group = sent
                else:
                    group = f"{group} {sent}".strip()
            parts.append((group, paragraph))
    return parts
