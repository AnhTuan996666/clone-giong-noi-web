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

1. Cài gói Node.js
2. Tìm Python, chưa có thì tự cài
3. Tạo `.venv` và cài thư viện Python
4. Tải sẵn model VieNeu-TTS vào `data/model` (thêm `-- --bo-model` để bỏ qua, model sẽ tải khi dùng lần đầu)
5. Chép giọng mặc định trong `defaults/` vào `data/`: giọng clone "Phat phap 2" và các bản nghe thử, dùng được ngay không cần clone
6. Build giao diện

Chạy lại bao nhiêu lần cũng được, bước đã xong thì bỏ qua. Chép thư mục dự án sang máy khác mà có sẵn `.venv` cũ thì lệnh tự tạo lại.

## Chọn thư mục lưu audio

Vào **Cài đặt** trên thanh bên → **Thư mục lưu audio**: gõ đường dẫn hoặc bấm **Chọn thư mục…** (mở hộp thoại chọn thư mục của Windows), rồi bấm **Lưu**. Từ đó mọi bản đọc MP3 được lưu thẳng vào thư mục này. Bài đã tạo trước đó vẫn ở chỗ cũ và vẫn nghe, tải, xoá được trong Lịch sử. Nút **Mở thư mục** mở thư mục đó trong Explorer.

## Chạy web

```bash
npm start
```

Mở http://127.0.0.1:3000. Khi sửa code thì dùng `npm run dev`. Đổi cổng: `npm start -- -p 4000`.

Trên Windows có thể bấm đúp `chay-web.bat`: lần đầu nó chạy `npm run setup`, các lần sau mở thẳng web.

Sau khi cài xong, web chạy không cần mạng.

## Cấu trúc

Code web nằm trong `src/`, viết bằng TypeScript, chia lớp rõ ràng:
**component** chỉ hiển thị → **hook** chứa logic → **store** (Zustand) giữ trạng thái → **service** gọi API.
Component không gọi `fetch` trực tiếp, mọi lời gọi API đi qua `src/services`.

```
src/
  app/                    Mỗi trang một route của Next.js
    page.tsx              /          Đọc văn bản
    _components/          Thành phần riêng trang Đọc: Editor, SettingsPanel, HistoryPanel
    library/page.tsx      /library   Thư viện giọng
    clone/page.tsx        /clone     Clone giọng
    clone/_components/    SampleSource, SampleCard, CloneResults
    settings/page.tsx     /settings  Thư mục lưu audio
    layout.tsx            Khung chung (AppShell) và CSS
    api/                  voices, presets, preview, speak, jobs, audio, settings: chỉ nhận yêu cầu rồi gọi lib/server
  components/             Thành phần dùng chung
    layout/               AppShell (thanh bên, thanh phát, theo dõi hàng chờ), Sidebar
    player/               Player, LivePlayer (phát trực tiếp lúc đang tạo), PlayerBar, PlayerProvider
    voices/               VoiceBrowser, VoicePicker, PreviewButton
    ui/                   Icon, Avatar, Toggle, Notice
    TaskStatus.tsx        Tiến độ việc nền và thông báo
  hooks/                  Logic và state của giao diện (component chỉ còn Props và JSX)
    use-speak-page.ts     Trang Đọc: ô soạn, tab, hộp chọn giọng
    use-speak-actions.ts  Tạo, phát, xoá bài ở trang Đọc
    use-text-insert.ts    Chèn chỗ ngắt, âm thanh vào ô soạn
    use-queue-sync.ts     Hỏi tiến độ hàng chờ với máy chủ, tự phát bài kế
    use-live-stream.ts    Phát trực tiếp bằng Web Audio trong lúc đang tạo
    use-audio-file.ts     Phát file MP3 trên thanh phát
    use-clone-form.ts     Toàn bộ logic trang Clone
    use-sample-player.ts  Nghe thử đoạn mẫu
    use-file-drop.ts      Kéo thả file
    use-recorder.ts       Thu âm bằng micro
    use-output-folder.ts  Trang Cài đặt
    use-voices.ts         Danh sách giọng, xoá giọng
    use-voice-filter.ts   Tìm và lọc giọng
    use-voice-picker.ts   Hộp thoại chọn giọng
    use-voice-preview.ts  Nghe thử giọng
    use-app-start.ts      Nạp dữ liệu khi mở web
    use-speak-player-visibility.ts  Ẩn/hiện thanh phát khi đổi trang
    use-pick.ts           Lấy nhiều trường của store, chỉ render lại khi các trường đó đổi
  stores/                 Trạng thái chung (Zustand), một store một mảng
    app-store.ts          Thông báo, việc nền đang chạy, tab đang mở
    voice-store.ts        Giọng và giọng đang chọn
    editor-store.ts       Văn bản đang soạn, tốc độ / cao độ / âm lượng
    history-store.ts      Lịch sử và bài đang nạp trong thanh phát
    queue-store.ts        Hàng chờ đọc và phát trực tiếp lần lượt
    clone-store.ts        Form Clone, giữ khi chuyển trang
    persist.ts            Lưu một số trường vào trình duyệt để F5 không mất
                          Quy ước tên: action là động từ (addToQueue, showError), boolean có is/has (isPlaying)
  services/               Gọi API: api-client.ts (dùng chung), voices-api, speech-api, jobs-api, settings-api
  lib/
    types.ts              Kiểu dữ liệu dùng chung
    constants.ts          Hằng số: đường dẫn trang, giới hạn (máy chủ dùng chung để kiểm tra lại)
    format.ts, storage.ts Định dạng giờ / dung lượng, đọc ghi trình duyệt
    server/               Chạy trên máy chủ: bật Python, đường dẫn, cài đặt, gửi file (đọc src/lib/server/README.md)
  styles/                 SCSS: globals.scss nạp các phần theo thứ tự; abstracts/ chứa biến và mixin
worker/                   Phần Python
  main.py                 Tiến trình do Node.js bật, nhận việc qua stdin, trả kết quả qua stdout
  download_model.py       Tải sẵn model, chạy trong npm run setup
  clonegiong/             config, text, dsp, media, cloner, jobs
scripts/                  setup.mjs (npm run setup), test.mjs (npm test)
defaults/                 Giọng clone và bản nghe thử có sẵn, setup chép vào data/
tests/                    Test Python và model giả (tests/fake)
data/                     Giọng, kết quả, model và nhật ký. Git bỏ qua thư mục này
```

Luồng một lần đọc văn bản: `useSpeakActions` → `queue-store.addToQueue` → `services/speech-api` → `POST /api/speak` → `lib/server/worker.ts` gửi việc cho `worker/main.py` → `clonegiong/jobs.py` đọc từng đoạn, ghi vào `data/tam/doan-<mã>/` để phát trực tiếp → xong thì lưu MP3 vào thư mục đã chọn. Trong lúc đó `useQueueSync` hỏi tiến độ và `LivePlayer` phát các đoạn đã xong.

## Kiểm thử

```bash
npm test          # test phần Python, dùng model giả nên chỉ mất vài giây
npm run lint      # ESLint
npm run typecheck # kiểm tra kiểu TypeScript
```

Muốn thử giao diện mà không cần model thật: đặt biến môi trường `CLONE_FAKE_MODEL=1` rồi `npm run dev`.

## Giọng mặc định

Muốn thêm một giọng clone làm mặc định cho mọi máy: chép file của nó từ `data/voices/` vào `defaults/voices/` rồi commit. Giọng trong `data/` không bao giờ được đẩy lên git. Lưu ý repo đang công khai: ai tải repo cũng dùng được giọng trong `defaults/`.

## Giọng của người khác

Chỉ clone khi chủ giọng đã đồng ý. Không dùng để giả danh, lừa đảo hay gán cho ai lời họ không nói. Web chỉ nhận kết nối từ chính máy này.
