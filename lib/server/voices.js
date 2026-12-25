import fs from "node:fs/promises";
import path from "node:path";
import { removeOutputs } from "./outputs";
import { VOICES } from "./paths";
import { removePreview } from "./previews";

const voiceFile = (id) => path.join(/* turbopackIgnore: true */ VOICES, `${id}.json`);
const readVoice = (id) => fs.readFile(voiceFile(id), "utf8").then(JSON.parse, () => null);

/** Các giọng đã clone: [{ id, name }], xếp theo tên. */
export async function listVoices() {
  const files = (await fs.readdir(VOICES).catch(() => [])).filter((f) => f.endsWith(".json"));
  const voices = await Promise.all(files.map(async (f) => {
    const id = f.slice(0, -5);
    const data = await readVoice(id);
    return data?.name ? { id, name: data.name } : null;
  }));
  return voices.filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, "vi"));
}

/** Xoá giọng cùng mọi thứ đi kèm: bản nghe thử và các bản đọc thử ở trang Clone. */
export async function removeVoice(id) {
  const data = (await readVoice(id)) ?? {};
  await fs.rm(voiceFile(id), { force: true });
  await removeOutputs(Array.isArray(data.trials) ? data.trials : []);
  // Giọng mới cùng tên sau này không được phát nhầm bản nghe thử cũ.
  if (data.name) await removePreview(data.name, false);
}
