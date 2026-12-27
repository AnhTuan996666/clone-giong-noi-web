# Clone giọng nói - Các việc thường làm

## Việc: đọc văn bản
**Khi nào**: người dùng muốn tạo audio từ văn bản
**Các bước**:
1. Trang Đọc văn bản (`/`): dán văn bản, chọn giọng, chỉnh tốc độ / cao độ / âm lượng
2. Bấm Tạo: bài vào hàng chờ (`queue-store.addToQueue` → `POST /api/speak`)
3. Python đọc từng đoạn, thanh phát phát trực tiếp khi đủ phần đệm
4. Xong thì MP3 lưu vào thư mục đã chọn ở trang Cài đặt và hiện trong Lịch sử

## Việc: clone giọng
**Khi nào**: người dùng muốn thêm giọng mới
**Các bước**:
1. Trang Clone (`/clone`): tải file lên hoặc thu âm (ít nhất 3 giây, nên 8 giây rõ tiếng)
2. Chọn đoạn mẫu, đặt tên, tích xác nhận chủ giọng đồng ý
3. Bấm Clone (`POST /api/voices`), xong thì đọc thử câu mẫu
4. Giọng lưu trong `data/voices/<mã>.json`

## Việc: đổi thư mục lưu audio
**Khi nào**: ổ đĩa đầy hoặc muốn lưu chỗ khác
**Các bước**:
1. Trang Cài đặt (`/settings`): gõ đường dẫn hoặc bấm Chọn thư mục…
2. Lưu: ghi vào `cau-hinh.json`, thư mục cũ được nhớ để bài cũ vẫn phát được

## Việc: xem lỗi
**Khi nào**: tạo giọng báo lỗi
**Các bước**:
1. Đọc `data/nhat-ky.txt` (lỗi của Python)
2. Đọc cửa sổ dòng lệnh đang chạy web (lỗi của Node.js)
3. Thiếu Python hay model thì chạy lại `npm run setup`
