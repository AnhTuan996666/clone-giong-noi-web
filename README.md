# Clone giọng nói, bản web chạy trên máy

Thu vài giây giọng mẫu, nhập văn bản, nhận file MP3 đọc bằng giọng đó. Giao diện và máy chủ viết bằng Next.js và Node.js. Phần tạo giọng dùng model [VieNeu-TTS v3 Turbo](https://github.com/pnnbao97/VieNeu-TTS), chạy bằng Python do Node.js tự bật và tắt.

## Cần có

- Node.js 20.9 trở lên: tải bản LTS tại https://nodejs.org
- Python 3.10 đến 3.13 bản 64-bit. Chưa có cũng được: trên Windows và macOS (có Homebrew) lệnh cài đặt tự cài Python 3.12. Trên Linux hãy tự cài trước, ví dụ `sudo apt install python3.12 python3.12-venv`.
- Có mạng ở lần cài đầu

## Cài đặt: một lệnh

```bash
npm run setup
```

Lệnh này tự làm hết, mất vài phút ở lần đầu:

0. Hỏi nơi lưu dữ liệu (chỉ ở lần cài đầu), ví dụ chọn ổ D cho đỡ nặng ổ C. Chọn sẵn không cần hỏi: `npm run setup -- --data D:`
1. Cài gói Node.js
2. Tìm Python, chưa có thì tự cài
3. Tạo `.venv` và cài thư viện Python
4. Tải sẵn model VieNeu-TTS vào `data/model` (thêm `-- --bo-model` để bỏ qua, model sẽ tải khi dùng lần đầu)
5. Chép giọng mặc định trong `defaults/` vào `data/`: giọng clone "Phat phap 2" và các bản nghe thử, dùng được ngay không cần clone
6. Build giao diện

Chạy lại bao nhiêu lần cũng được, bước đã xong thì bỏ qua. Chép thư mục dự án sang máy khác mà có sẵn `.venv` cũ thì lệnh tự tạo lại.

## Chọn thư mục lưu audio

Vào **Cài đặt** trên thanh bên → **Thư mục lưu audio**: gõ đường dẫn hoặc bấm **Chọn thư mục…** (mở hộp thoại chọn thư mục của Windows), rồi bấm **Lưu**. Từ đó mọi bản đọc MP3 được lưu thẳng vào thư mục này. Bài đã tạo trước đó vẫn ở chỗ cũ và vẫn nghe, tải, xoá được trong Lịch sử. Nút **Mở thư mục** mở thư mục đó trong Explorer.

## Đổi chỗ lưu dữ liệu

Thư mục data chứa model (khoảng 600 MB), giọng đã clone, bản nghe thử, và các bản đọc nếu chưa chọn thư mục audio riêng. Mặc định nó nằm trong thư mục dự án. Muốn chuyển sang ổ khác:

```bash
npm run data              # hiện các ổ và dung lượng trống, gõ số để chọn
npm run data -- D:        # chuyển sang D:\CloneGiong\data
npm run data -- "E:\Du lieu giong"
npm run data -- mac-dinh  # về lại thư mục data trong dự án
```

Tắt web trước khi chuyển. Dữ liệu cũ được chép sang chỗ mới, kiểm tra đủ rồi mới xoá chỗ cũ. Nơi lưu được ghi vào `cau-hinh.json` ở gốc dự án (riêng từng máy, không đẩy lên git). Cũng có thể đặt bằng biến môi trường `CLONE_DATA_DIR`.

## Chạy web

```bash
npm start
```

Mở http://127.0.0.1:3000. Khi sửa code thì dùng `npm run dev`. Đổi cổng: `npm start -- -p 4000`.

Trên Windows có thể bấm đúp `chay-web.bat`: lần đầu nó chạy `npm run setup`, các lần sau mở thẳng web.

Sau khi cài xong, web chạy không cần mạng.

## Cấu trúc

```
app/                    Route của Next.js, chỉ nhận yêu cầu rồi gọi lib/server
  page.jsx, layout.jsx
  api/                  voices, presets, preview, speak, jobs, audio, settings
components/             Giao diện, chia theo màn hình
  app-shell.jsx         Thanh bên và chuyển màn hình
  speak/                Đọc văn bản: khung soạn, cài đặt, lịch sử
  voices/               Thư viện giọng, hộp thoại chọn giọng, nghe thử
  clone/                Clone giọng: chọn file / thu âm, đoạn mẫu, kết quả
  player/               Thanh phát và phát trực tiếp trong lúc tạo
  settings/             Cài đặt: thư mục lưu audio
  ui/                   Biểu tượng, ảnh giọng, công tắc, thông báo
hooks/                  Logic dùng chung của giao diện
  use-speak-queue.js    Hàng chờ đọc văn bản, giữ qua F5, phát trực tiếp lần lượt
  use-voices.js         Danh sách giọng và giọng đang chọn
  use-job-runner.js     Chạy và theo dõi việc nền (clone)
  use-voice-preview.js  Nghe thử giọng
  use-recorder.js       Thu âm bằng micro
  use-stored.js         useState có lưu vào trình duyệt
lib/
  data-dir.mjs          Thư mục data và thư mục audio đang ở đâu (cau-hinh.json), dùng chung cho web và script
  client/               Chạy trên trình duyệt: gọi API, lưu trình duyệt, định dạng
  server/               Chạy trên máy chủ: bật Python, đường dẫn, kiểm tra đầu vào, gửi file
styles/                 CSS theo từng khu, nạp theo thứ tự trong app/layout.jsx
worker/                 Phần Python
  main.py               Tiến trình do Node.js bật, nhận việc qua stdin, trả kết quả qua stdout
  download_model.py     Tải sẵn model, chạy trong npm run setup
  clonegiong/           config, text, dsp, media, cloner, jobs
scripts/                setup.mjs (npm run setup), data.mjs (npm run data), test.mjs (npm test)
defaults/               Giọng clone và bản nghe thử có sẵn, setup chép vào data/
tests/                  Test Python và model giả (tests/fake)
data/                   Giọng, kết quả, model và nhật ký (đổi chỗ được bằng npm run data). Git bỏ qua thư mục này
```

Luồng một lần đọc văn bản: `components/speak` → `POST /api/speak` → `lib/server/worker.js` gửi việc cho `worker/main.py` → `clonegiong/jobs.py` đọc từng đoạn, ghi vào `data/tam/doan-<mã>/` để phát trực tiếp → xong thì lưu MP3 vào `data/outputs`.

## Kiểm thử

```bash
npm test
```

Chạy test phần Python bằng model giả nên chỉ mất vài giây. Muốn thử giao diện mà không cần model thật: đặt biến môi trường `CLONE_FAKE_MODEL=1` rồi `npm run dev`.

## Giọng mặc định

Muốn thêm một giọng clone làm mặc định cho mọi máy: chép file của nó từ `data/voices/` vào `defaults/voices/` rồi commit. Giọng trong `data/` không bao giờ được đẩy lên git. Lưu ý repo đang công khai: ai tải repo cũng dùng được giọng trong `defaults/`.

## Giọng của người khác

Chỉ clone khi chủ giọng đã đồng ý. Không dùng để giả danh, lừa đảo hay gán cho ai lời họ không nói. Web chỉ nhận kết nối từ chính máy này.
