# src/lib/server — code chạy phía máy chủ

Chỉ các file `route.ts` trong `src/app/api` được dùng code ở đây. Trình duyệt không bao giờ tải các file này.

## Một yêu cầu đi qua những đâu

```
Trình duyệt                  src/services/*-api.ts     gọi fetch("/api/...")
   │
   ▼
src/app/api/.../route.ts     đọc tham số, kiểm tra, gọi hàm trong lib/server
   │
   ▼
src/lib/server/*.ts          làm việc thật: đọc ghi file, gửi việc cho Python
   │
   ▼
worker/main.py (Python)      chạy model đọc giọng, clone giọng
```

Ví dụ, khi bấm **Tạo audio**:

1. Trình duyệt gửi `POST /api/speak { text, voice, ... }`.
2. `api/speak/route.ts` kiểm tra dữ liệu rồi gọi `runJob("speak", ...)` trong `worker.ts`. Hàm trả về ngay một mã việc.
3. `worker.ts` gửi việc cho Python. Python đọc từng đoạn và báo tiến độ.
4. Trình duyệt hỏi `GET /api/jobs/<mã việc>` vài trăm ms một lần cho tới khi việc xong. Trong lúc chờ, nó phát các đoạn đã xong qua `/api/jobs/<mã>/parts/<số>`.
5. Việc xong thì trình duyệt phát file qua `GET /api/audio/<tên>.mp3`.

## Các file

| File | Làm gì |
|---|---|
| `http.ts` | `apiRoute()` bọc mọi route: chỉ nhận yêu cầu từ máy này và đổi lỗi thành câu báo. `sendFile()` gửi file audio. |
| `errors.ts` | `UserError`: lỗi có câu báo cho người dùng, vd. "Chưa nhập văn bản." |
| `validate.ts` | Kiểm tra dữ liệu gửi lên: tên file, mã giọng, số trong khoảng cho phép. |
| `paths.ts` | Đường dẫn các thư mục trong `data/`. |
| `config.ts` | Thư mục lưu audio, đọc và ghi trong `cau-hinh.json`. |
| `files.ts` | Hàm đọc, ghi, xoá file dùng chung. |
| `worker.ts` | Bật Python, gửi việc, theo dõi tiến độ từng việc. |
| `outputs.ts` | Tìm và xoá file audio đã tạo. |
| `voices.ts` | Danh sách giọng đã clone, xoá giọng. |
| `presets.ts` | Danh sách giọng mẫu có sẵn. |
| `previews.ts` | File nghe thử của từng giọng. |
| `settings.ts` | Trang Cài đặt: xem, đổi và mở thư mục audio. |
| `folder-picker.ts` | Hộp thoại "Chọn thư mục…" của Windows, macOS và Linux. |
| `keep-alive.ts` | Giữ giá trị (tiến trình Python…) khi `npm run dev` nạp lại code. |

## Viết một route mới

```ts
import { UserError } from "@/lib/server/errors";
import { apiRoute, readJsonBody } from "@/lib/server/http";

export const POST = apiRoute(async (req) => {
  const body = await readJsonBody(req);
  if (!body.name) {
    throw new UserError("Chưa nhập tên."); // trình duyệt nhận { error: "Chưa nhập tên." }, mã 400
  }
  return Response.json({ hello: body.name });
});
```
