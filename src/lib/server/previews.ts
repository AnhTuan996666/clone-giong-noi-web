import { createHash } from "node:crypto";
import { exists, joinPath, removeFile } from "./files";
import { PREVIEWS } from "./paths";

// Bản nghe thử: mỗi giọng một file MP3 ngắn trong data/nghe-thu.
// Tên file là mã băm 16 ký tự của "mau:<tên>" (giọng mẫu) hoặc "toi:<tên>" (giọng đã clone).

export function previewKey(voiceName: string, isPreset: boolean): string {
  const text = `${isPreset ? "mau" : "toi"}:${voiceName}`;
  return createHash("sha256").update(text).digest("hex").slice(0, 16);
}

export function previewFile(key: string): string {
  return joinPath(PREVIEWS, `${key}.mp3`);
}

export function hasPreview(key: string): Promise<boolean> {
  return exists(previewFile(key));
}

export async function removePreview(voiceName: string, isPreset: boolean): Promise<void> {
  await removeFile(previewFile(previewKey(voiceName, isPreset)));
}
