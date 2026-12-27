import type { Voice } from "@/lib/types";
import { exists, joinPath, listDir, readJsonFile } from "./files";
import { ROOT } from "./paths";

interface PresetFile {
  presets?: Record<string, { description?: string; featured?: number }>;
}

// Danh sách giọng mẫu đi kèm thư viện vieneu. Đọc thẳng file để không phải nạp model.
let cache: Voice[] | undefined;

async function presetsFile(): Promise<string | null> {
  // Windows: .venv/Lib/site-packages; Linux, macOS: .venv/lib/pythonX.Y/site-packages
  const venv = joinPath(ROOT, ".venv");
  const tail = ["site-packages", "vieneu", "assets", "voices_v3_turbo.json"];
  const pythons = (await listDir(joinPath(venv, "lib"))).filter((d) => d.startsWith("python"));
  for (const f of [joinPath(venv, "Lib", ...tail), ...pythons.map((d) => joinPath(venv, "lib", d, ...tail))]) {
    if (await exists(f)) return f;
  }
  return null;
}

export async function listPresets(): Promise<Voice[]> {
  if (cache) return cache;
  const file = await presetsFile();
  if (!file) return [];
  const { presets = {} } = await readJsonFile<PresetFile>(file, {});
  const list = Object.entries(presets).map(([name, v]): Voice => {
    const [gender = "", region = "", style = ""] = (v.description ?? "").split("·").map((s) => s.trim());
    return { id: `mau:${name}`, name, preset: true, gender, region, style, featured: v.featured ?? null };
  });
  // Giọng nổi bật lên đầu, giữ thứ tự còn lại.
  list.sort((a, b) => Number(a.featured == null) - Number(b.featured == null) || (a.featured ?? 0) - (b.featured ?? 0));
  return (cache = list);
}
