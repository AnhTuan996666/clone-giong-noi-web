import type { Voice } from "@/lib/types";
import { exists, joinPath, listDir, readJsonFile } from "./files";
import { ROOT } from "./paths";

// Danh sách giọng mẫu có sẵn trong thư viện Python vieneu.
// Đọc thẳng file JSON của thư viện, không cần bật Python hay nạp model.

/** Nội dung file voices_v3_turbo.json (chỉ những phần cần dùng). */
interface PresetsJson {
  presets?: Record<string, {
    /** Dạng "Nữ · Miền Bắc · Truyền cảm". */
    description?: string;
    /** Có số thì là giọng nổi bật, số nhỏ xếp trước. */
    featured?: number;
  }>;
}

/** Danh sách không đổi khi đang chạy nên chỉ đọc một lần. */
let cachedPresets: Voice[] | null = null;

export async function listPresets(): Promise<Voice[]> {
  if (cachedPresets) return cachedPresets;

  const file = await findPresetsFile();
  if (!file) return [];

  const json = await readJsonFile<PresetsJson>(file, {});
  const presets = Object.entries(json.presets ?? {}).map(([name, info]) => toVoice(name, info.description, info.featured));
  presets.sort(featuredFirst);

  cachedPresets = presets;
  return presets;
}

function toVoice(name: string, description = "", featured?: number): Voice {
  const [gender = "", region = "", style = ""] = description.split("·").map((part) => part.trim());
  return { id: `mau:${name}`, name, preset: true, gender, region, style, featured: featured ?? null };
}

/** Giọng nổi bật lên đầu (theo số featured), các giọng còn lại giữ nguyên thứ tự. */
function featuredFirst(a: Voice, b: Voice): number {
  if (a.featured != null && b.featured != null) return a.featured - b.featured;
  if (a.featured != null) return -1;
  if (b.featured != null) return 1;
  return 0;
}

/**
 * Tìm file voices_v3_turbo.json trong thư viện vieneu đã cài ở .venv:
 * - Windows:      .venv/Lib/site-packages/vieneu/...
 * - Linux, macOS: .venv/lib/python3.x/site-packages/vieneu/...
 */
async function findPresetsFile(): Promise<string | null> {
  const venv = joinPath(ROOT, ".venv");
  const insideSitePackages = ["site-packages", "vieneu", "assets", "voices_v3_turbo.json"];

  const candidates = [joinPath(venv, "Lib", ...insideSitePackages)];
  for (const folder of await listDir(joinPath(venv, "lib"))) {
    if (folder.startsWith("python")) {
      candidates.push(joinPath(venv, "lib", folder, ...insideSitePackages));
    }
  }

  for (const file of candidates) {
    if (await exists(file)) return file;
  }
  return null;
}
