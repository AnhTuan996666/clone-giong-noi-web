"""Các lỗi dùng chung."""


class CloneError(ValueError):
    """Lỗi do đầu vào, thông báo được in thẳng cho người dùng đọc."""


class Cancelled(Exception):
    """Người dùng bấm Dừng."""
