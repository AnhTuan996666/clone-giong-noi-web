import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { PREVIEWS } from "./paths";

// Mỗi giọng một file nghe thử, tên file là mã băm của loại giọng + tên giọng.
export const previewKey = (voice: string, preset: boolean) =>
  createHash("sha256").update(`${preset ? "mau" : "toi"}:${voice}`).digest("hex").slice(0, 16);

export const previewFile = (key: string) => path.join(/* turbopackIgnore: true */ PREVIEWS, `${key}.mp3`);

export const hasPreview = (key: string) => fs.stat(previewFile(key)).then(() => true, () => false);

export const removePreview = (voice: string, preset: boolean) => fs.rm(previewFile(previewKey(voice, preset)), { force: true });
