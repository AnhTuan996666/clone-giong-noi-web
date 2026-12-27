import { joinPath, listDir, readJsonFile, removeFile } from "./files";
import { removeOutputs } from "./outputs";
import { VOICES } from "./paths";
import { removePreview } from "./previews";

// Giọng đã clone: mỗi giọng một file data/voices/<mã>.json do Python tạo ra.

/** Nội dung file giọng (chỉ những phần cần dùng ở đây). */
interface VoiceJson {
  name?: string;
  /** Tên các bản đọc thử ở trang Clone, xoá cùng giọng. */
  trials?: string[];
}

function voiceFile(id: string): string {
  return joinPath(VOICES, `${id}.json`);
}

function readVoiceFile(id: string): Promise<VoiceJson> {
  return readJsonFile<VoiceJson>(voiceFile(id), {});
}

/** Các giọng đã clone, xếp theo tên. */
export async function listVoices(): Promise<{ id: string; name: string }[]> {
  const fileNames = (await listDir(VOICES)).filter((fileName) => fileName.endsWith(".json"));

  const voices: { id: string; name: string }[] = [];
  for (const fileName of fileNames) {
    const id = fileName.replace(/\.json$/, "");
    const data = await readVoiceFile(id);
    if (data.name) voices.push({ id, name: data.name });
  }

  voices.sort((a, b) => a.name.localeCompare(b.name, "vi"));
  return voices;
}

/** Xoá giọng cùng những thứ đi kèm: các bản đọc thử ở trang Clone và bản nghe thử. */
export async function removeVoice(id: string): Promise<void> {
  const data = await readVoiceFile(id);

  await removeFile(voiceFile(id));
  await removeOutputs(Array.isArray(data.trials) ? data.trials : []);

  // Xoá bản nghe thử để giọng mới cùng tên sau này không phát nhầm bản cũ.
  if (data.name) await removePreview(data.name, false);
}
