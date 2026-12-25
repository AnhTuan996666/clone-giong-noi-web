"""Vá chỗ không tương thích giữa các phiên bản thư viện."""


def support_tokenizers_1():
    """tokenizers 1.x chuyển encode() sang CompiledTokenizer, vieneu 3.9 vẫn gọi Tokenizer.encode()."""
    import tokenizers
    if hasattr(tokenizers.Tokenizer, "encode"):
        return  # bản 0.x, không cần sửa
    original = tokenizers.Tokenizer

    class Tokenizer:
        @staticmethod
        def from_file(path):
            return original.from_file(path).compile()

        def __getattr__(self, name):
            return getattr(original, name)

    tokenizers.Tokenizer = Tokenizer
