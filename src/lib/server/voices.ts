import { joinPath, listDir, readJsonFile, removeFile } from "./files";
import { removeOutputs } from "./outputs";
import { VOICES } from "./paths";
import { removePreview } from "./previews";

interface VoiceFile {
  name?: string;
  /** Các bản đọc thử ở trang Clone, xoá cùng giọng. */
  trials?: string[];
}

const voiceFile = (id: string) => joinPath(VOICES, `${id}.json`);
const readVoice = (id: string) => readJsonFile<VoiceFile>(voiceFile(id), {});

/** Các giọng đã clone: [{ id, name }], xếp theo tên. */
export async function listVoices(): Promise<{ id: string; name: string }[]> {
  const files = (await listDir(VOICES)).filter((f) => f.endsWith(".json"));
  const voices = await Promise.all(files.map(async (f) => {
    const id = f.slice(0, -5);
    const data = await readVoice(id);
    return data.name ? { id, name: data.name } : null;
  }));
  return voices.filter((v) => v != null).sort((a, b) => a.name.localeCompare(b.name, "vi"));
}

/** Xoá giọng cùng mọi thứ đi kèm: bản nghe thử và các bản đọc thử ở trang Clone. */
export async function removeVoice(id: string): Promise<void> {
  const data = await readVoice(id);
  await removeFile(voiceFile(id));
  await removeOutputs(Array.isArray(data.trials) ? data.trials : []);
  // Giọng mới cùng tên sau này không được phát nhầm bản nghe thử cũ.
  if (data.name) await removePreview(data.name, false);
}
