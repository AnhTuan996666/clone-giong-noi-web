import fs from "node:fs";
import { getAllOutputDirs } from "./config";
import { joinPath, removeFile } from "./files";
import { isOutputName } from "./validate";

// File audio đã tạo. Có thể nằm ở thư mục đang dùng hoặc thư mục đã dùng trước đó (xem config.ts).

/** Đường dẫn file MP3 của một bản đọc. Không thấy ở đâu thì trả đường dẫn trong thư mục đang dùng. */
export function outputFile(name: string): string {
  const dirs = getAllOutputDirs();
  for (const dir of dirs) {
    const filePath = joinPath(dir, `${name}.mp3`);
    if (fs.existsSync(filePath)) return filePath;
  }
  return joinPath(dirs[0], `${name}.mp3`);
}

/** Xoá các bản đọc khỏi ổ đĩa, ở mọi thư mục audio. Xoá cả file WAV của các bản cũ nếu còn. */
export async function removeOutputs(names: string[]): Promise<void> {
  const validNames = names.filter(isOutputName);

  const filesToRemove: string[] = [];
  for (const dir of getAllOutputDirs()) {
    for (const name of validNames) {
      filesToRemove.push(joinPath(dir, `${name}.mp3`));
      filesToRemove.push(joinPath(dir, `${name}.wav`));
    }
  }

  await Promise.all(filesToRemove.map(removeFile));
}
