# Clone giọng nói - Quy tắc code

Dựa theo quy tắc của `D:\ai-youtube\.claude\rules.md`, sửa cho hợp dự án này (không có NestJS, Tailwind, i18n, đăng nhập).

## Kiến trúc

- Next.js 16 (App Router, thư mục `src/`), React 19, TypeScript strict, Zustand 5, SCSS
- Phần Python (`worker/`) chạy model VieNeu-TTS v3 Turbo (ONNX) trên máy, Node.js bật nó và nói chuyện qua stdin/stdout
- Chỉ chạy trên máy này (localhost:3000), không có tài khoản người dùng

Luồng một yêu cầu:
```
Component → Hook → Store → Service → api-client.ts
  → src/app/api/**/route.ts → src/lib/server/*.ts → worker/main.py (Python)
```

## Frontend

### Component
- Component và hook viết bằng `function`, KHÔNG dùng arrow function
- Arrow function chỉ dùng cho: callback, handler trong JSX, hàm tiện ích ngắn
- Component KHÔNG import từ `services/` — gọi qua hook
- Component chỉ chứa `interface XxxProps` và JSX. State, effect, logic đặt trong `hooks/use-*.ts`
- Kiểu dữ liệu dùng chung đặt ở `lib/types.ts`, không khai báo trong component
- Hàm chỉ ghép đường dẫn (không gọi API) đặt ở `lib/`, vd. `lib/media-urls.ts`

### Thư mục
```
src/app/                 → mỗi trang một route: / (Đọc văn bản), /library, /clone, /settings
src/app/<trang>/_components/ → component chỉ trang đó dùng
src/app/api/**/route.ts  → API, chỉ nhận yêu cầu rồi gọi lib/server
src/components/layout/   → AppShell, Sidebar
src/components/player/   → thanh phát
src/components/voices/   → danh sách giọng, hộp chọn giọng
src/components/ui/       → Icon, Avatar, Toggle, Notice (dùng lại được)
src/hooks/use-*.ts       → logic và state của giao diện
src/stores/*-store.ts    → state chung (Zustand), một store một mảng
src/services/*-api.ts    → gọi API, tất cả dùng apiFetch trong api-client.ts
src/lib/                 → types, constants, format, storage, utils
src/lib/server/          → code chỉ chạy trên máy chủ (xem src/lib/server/README.md)
src/styles/              → SCSS
```

### Đặt tên
- File: `kebab-case.ts`. Component: `PascalCase.tsx`. Hook: `use-xxx.ts` → `useXxx`
- Store: `useXxxStore`, kiểu state `XxxState`
- Action trong store là động từ + danh từ: `addToQueue`, `finishItem`, `showError`, `setSelectedVoice`
- Boolean có tiền tố `is` / `has` / `should`: `isPlaying`, `hasConsent`, `shouldDenoise`
- Selector: `selectXxx`, vd. `selectCurrentVoice`, `selectIsBusy`
- Service theo kiểu get / create / update / delete: `getVoices`, `createSpeech`, `updateOutputDir`, `deleteVoice`
- Tên biến đầy đủ, không viết tắt một chữ (`m`, `n`, `L`, `q`)

### Store
- Trường cần giữ qua F5 khai báo bằng `persistFields()` trong `stores/persist.ts`, giữ nguyên khoá localStorage cũ
- Lấy nhiều trường một lúc dùng `usePick(store, "a", "b")` (hooks/use-pick.ts)
- Selector trả về đối tượng mới phải dùng kèm `useShallow`

### Style
- Chỉ dùng SCSS trong `src/styles/`, không viết style inline (trừ biến động như `--fill` cho thanh trượt)
- `globals.scss` nạp các phần theo thứ tự; luật nạp sau đè luật nạp trước, `_responsive` nạp cuối
- Màu chính là biến CSS trong `_base.scss` (`--ink`, `--accent`, `--line`…)
- Màu phụ, điểm ngắt màn hình, bóng đổ, font là biến SCSS trong `abstracts/_variables.scss` — không viết lại mã màu
- Dùng mixin trong `abstracts/_mixins.scss`: `tablet`, `mobile`, `touch`, `size()`, `ellipsis`, `center`, `range-track()`
- Mỗi file SCSS bắt đầu bằng `@use "abstracts" as *;`
- Không dùng tên, logo hay giao diện nhận ra được của sản phẩm khác

## Máy chủ (src/app/api + src/lib/server)

- Mọi route bọc bằng `apiRoute()` trong `lib/server/http.ts`: chặn yêu cầu không từ máy này, đổi lỗi thành câu báo
- Route tự trả `Response.json(...)`, không có gì để trả thì `okResponse()`
- Kiểm tra tham số bằng `if (...) throw new UserError("câu báo")`, không dùng hàm assertion
- `UserError` cho lỗi người dùng đọc được (tiếng Việt). Lỗi khác trả câu chung, chi tiết in ra cửa sổ dòng lệnh
- Đọc ghi file qua `lib/server/files.ts` (đã có chú thích `turbopackIgnore`)
- Viết từng bước cho dễ đọc, không gộp nhiều thao tác vào một dòng
- Không dùng `any` — dùng `unknown` rồi kiểm tra, lỗi lấy câu bằng `errorMessage(e)`

## Python (worker/)

- Nhận việc qua stdin, trả kết quả qua stdout, mỗi dòng một JSON có `id` và `type`
- Tên thư mục trong `worker/clonegiong/config.py` phải khớp `src/lib/server/paths.ts`
- Lỗi chi tiết ghi vào `data/nhat-ky.txt`
- Chỉ xuất MP3 (không giữ WAV)

## Dữ liệu và an toàn

- `data/` KHÔNG BAO GIỜ đẩy lên git (giọng nói là dữ liệu cá nhân). Giọng mặc định để trong `defaults/`
- `cau-hinh.json` (thư mục lưu audio của từng máy) không đẩy lên git
- Clone giọng bắt buộc có xác nhận chủ giọng đồng ý (`consent=1`)
- Xoá bài hay xoá giọng thì xoá luôn file trên ổ
- Test chỉ được xoá đúng những file và giọng do chính test tạo ra, không xoá giọng hay bài của người dùng

## Kiểm tra trước khi commit

- `npm run typecheck` — TypeScript
- `npm run lint` — ESLint (eslint-config-next core-web-vitals + typescript)
- `npm test` — test Python
- `npm run build` — dừng server đang chạy trước khi build
- Test trình duyệt không giao diện phải có `--mute-audio`

## Git

- Nhánh chính: `main`. Tính năng mới: `feature/xxx`
- Commit message ngắn gọn, nói rõ đã đổi gì
- Không commit `data/`, `cau-hinh.json`, `.claude/settings.local.json`

## Môi trường

- Web: cổng 3000 (`npm run dev` / `npm start`)
- Python: `.venv/` (Windows: `.venv/Scripts/python.exe`), cài bằng `npm run setup`
- Model: VieNeu-TTS v3 Turbo, tải sẵn trong `npm run setup`
