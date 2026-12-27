// Đường dẫn tới file audio trên máy chủ, để gắn vào <audio src> hay <a href>.
// Chỉ ghép chuỗi, không gọi API, nên component dùng thẳng được.

/** File MP3 đã tạo. download: thêm ?tai để trình duyệt tải về thay vì phát. */
export function getAudioUrl(file: string, download = false): string {
  return `/api/audio/${file}.mp3${download ? "?tai" : ""}`;
}

/** Bản nghe thử của một giọng. */
export function getPreviewUrl(file: string): string {
  return `/api/preview/${file}`;
}
