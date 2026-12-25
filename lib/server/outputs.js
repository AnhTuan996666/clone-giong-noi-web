import fs from "node:fs/promises";
import path from "node:path";
import { OUTPUTS } from "./paths";
import { isOutputName } from "./validate";

export const outputFile = (name) => path.join(/* turbopackIgnore: true */ OUTPUTS, `${name}.mp3`);

/** Xoá một bản đọc khỏi ổ đĩa (cả WAV của bản cũ, nếu còn). */
export async function removeOutputs(names) {
  const valid = names.filter(isOutputName);
  await Promise.all(valid.flatMap((n) => ["mp3", "wav"].map((ext) =>
    fs.rm(path.join(/* turbopackIgnore: true */ OUTPUTS, `${n}.${ext}`), { force: true }))));
}
