import fs from "node:fs";
import path from "node:path";
import { allOutputDirs } from "./paths";
import { isOutputName } from "./validate";

/** File MP3 của một bản đọc: tìm ở thư mục đang dùng trước, rồi các thư mục đã dùng trước đó. */
export function outputFile(name: string): string {
  const files = allOutputDirs().map((d) => path.join(/* turbopackIgnore: true */ d, `${name}.mp3`));
  return files.find((f) => fs.existsSync(f)) ?? files[0];
}

/** Xoá bản đọc khỏi ổ đĩa (cả WAV của bản cũ, nếu còn), ở mọi thư mục audio. */
export async function removeOutputs(names: string[]): Promise<void> {
  const valid = names.filter(isOutputName);
  await Promise.all(allOutputDirs().flatMap((d) => valid.flatMap((n) => ["mp3", "wav"].map((ext) =>
    fs.promises.rm(path.join(/* turbopackIgnore: true */ d, `${n}.${ext}`), { force: true })))));
}
