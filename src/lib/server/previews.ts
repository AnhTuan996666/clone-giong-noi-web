import { createHash } from "node:crypto";
import { exists, joinPath, removeFile } from "./files";
import { PREVIEWS } from "./paths";

// Mỗi giọng một file nghe thử, tên file là mã băm của loại giọng + tên giọng.
export const previewKey = (voice: string, preset: boolean) =>
  createHash("sha256").update(`${preset ? "mau" : "toi"}:${voice}`).digest("hex").slice(0, 16);

export const previewFile = (key: string) => joinPath(PREVIEWS, `${key}.mp3`);

export const hasPreview = (key: string) => exists(previewFile(key));

export const removePreview = (voice: string, preset: boolean) => removeFile(previewFile(previewKey(voice, preset)));
