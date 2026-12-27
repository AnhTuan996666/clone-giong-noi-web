import fs from "node:fs";
import { joinPath, removeFile } from "./files";
import { allOutputDirs } from "./paths";
import { isOutputName } from "./validate";

/** File MP3 của một bản đọc: tìm ở thư mục đang dùng trước, rồi các thư mục đã dùng trước đó. */
export function outputFile(name: string): string {
  const files = allOutputDirs().map((d) => joinPath(d, `${name}.mp3`));
  return files.find((f) => fs.existsSync(f)) ?? files[0];
}

/** Xoá bản đọc khỏi ổ đĩa (cả WAV của bản cũ, nếu còn), ở mọi thư mục audio. */
export async function removeOutputs(names: string[]): Promise<void> {
  const files = allOutputDirs().flatMap((d) => names.filter(isOutputName).flatMap((n) => [`${n}.mp3`, `${n}.wav`].map((f) => joinPath(d, f))));
  await Promise.all(files.map(removeFile));
}
