# Clone giọng nói - Quy trình làm việc

## Quy trình 1: Thêm tính năng

1. **Plan** — Xác định phạm vi, các file bị ảnh hưởng
2. **Máy chủ trước** — `src/lib/server/*.ts` (làm việc thật) → `src/app/api/**/route.ts` (nhận yêu cầu)
3. **Python** (nếu cần model) — thêm lệnh trong `worker/clonegiong/jobs.py`
4. **Service** — `src/services/*-api.ts` (gọi API qua `apiFetch`)
5. **Store** (nếu là state chung) — `src/stores/*-store.ts`
6. **Hook** — `src/hooks/use-*.ts` (logic, state)
7. **Giao diện** — component/page chỉ gọi hook và vẽ JSX
8. **Style** — SCSS trong `src/styles/`, dùng biến và mixin có sẵn
9. **Kiểm tra** — `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`
10. **Tài liệu** — cập nhật `README.md` (mục Cấu trúc) nếu thêm file hay thư mục mới

## Quy trình 2: Thêm trang

1. Tạo `src/app/<trang>/page.tsx` (tự nằm trong AppShell của `layout.tsx`)
2. Thêm đường dẫn vào `ROUTES` trong `src/lib/constants.ts`
3. Thêm mục vào `NAV` trong `src/components/layout/Sidebar.tsx`
4. Logic của trang để trong `src/hooks/use-<trang>-page.ts`
5. Component riêng của trang để trong `src/app/<trang>/_components/`
6. Style thêm file `src/styles/_<trang>.scss` và `@use` trong `globals.scss` (trước `_responsive`)

## Quy trình 3: Thêm API

1. Viết hàm xử lý trong `src/lib/server/<mảng>.ts`
2. Tạo `src/app/api/<đường dẫn>/route.ts`, bọc bằng `apiRoute()`
3. Kiểm tra tham số bằng `if (...) throw new UserError(...)`, dùng `readText` / `readNumber` trong `validate.ts`
4. Thêm hàm gọi trong `src/services/<mảng>-api.ts`
5. Thử bằng curl: đúng tham số → 200, sai → 400, không có → 404, gọi từ trang khác → 403
6. Cập nhật bảng file trong `src/lib/server/README.md` nếu thêm file mới

## Quy trình 4: Thêm state cần giữ qua F5

1. Thêm trường vào store, khai báo trong `persistFields()` kèm hàm `read` lọc dữ liệu cũ
2. Thêm khoá vào `KEYS` trong `src/lib/storage.ts`, không đổi khoá đã có (sẽ mất dữ liệu của người dùng)
3. F5 thử: dữ liệu còn, dữ liệu hỏng thì về mặc định

## Quy trình 5: Đổi phần Python / model

1. Sửa trong `worker/clonegiong/`
2. Đổi tên thư mục dữ liệu thì sửa cả `worker/clonegiong/config.py` và `src/lib/server/paths.ts`
3. Chạy `npm test` (dùng model giả trong `tests/fake`, không cần model thật)
4. Khởi động lại web để bật lại tiến trình Python

## Quy trình 6: Đổi giao diện

1. Sửa component trong `src/components/` hoặc `src/app/**/_components/`
2. Tìm mọi chỗ dùng component đó
3. Màu dùng biến CSS (`var(--accent)`) hoặc biến SCSS (`$ink-hover`), không viết mã màu mới
4. Thử màn hình rộng, máy tính bảng (≤ 1080px) và điện thoại (≤ 720px)
5. Chụp màn hình trước và sau để so sánh

## Quy trình 7: Cài trên máy mới

1. Cài Node.js. Python 3.10–3.13 bản 64-bit (setup tự cài trên Windows và macOS nếu chưa có)
2. `npm run setup` — cài thư viện Node, tạo `.venv`, cài thư viện Python, tải model
3. `npm start` (hoặc mở `chay-web.bat`: lần đầu tự chạy setup)
4. Vào trang Cài đặt chọn thư mục lưu audio
