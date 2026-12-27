# Clone giọng nói

Web chạy trên máy: đọc văn bản bằng giọng đã clone hoặc giọng có sẵn (model VieNeu-TTS v3 Turbo).
Next.js 16 + React 19 + TypeScript + Zustand + SCSS, phần model chạy bằng Python trong `worker/`.

Trước khi code, đọc và làm theo:
- `.claude/rules.md` — quy tắc code: kiến trúc, đặt tên, style, máy chủ, dữ liệu
- `.claude/workflows.md` — các bước khi thêm tính năng, trang, API, đổi giao diện
- `.claude/skills.md` — các việc người dùng hay làm và luồng chạy của chúng

Cấu trúc thư mục chi tiết: `README.md`. Code phía máy chủ: `src/lib/server/README.md`.
