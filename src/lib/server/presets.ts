import fs from "node:fs/promises";
import path from "node:path";
import type { Voice } from "@/lib/types";
import { ROOT } from "./paths";

interface PresetFile {
  presets?: Record<string, { description?: string; featured?: number }>;
}

// Danh sách giọng mẫu đi kèm thư viện vieneu. Đọc thẳng file để không phải nạp model.
let cache: Voice[] | undefined;

async function presetsFile(): Promise<string | null> {
  const venv = path.join(/*turbopackIgnore: true*/ ROOT, ".venv");
  const tail = ["site-packages", "vieneu", "assets", "voices_v3_turbo.json"];
  const tries = [path.join(venv, "Lib", ...tail)];
  const lib = await fs.readdir(/*turbopackIgnore: true*/ path.join(venv, "lib")).catch((): string[] => []);
  for (const d of lib) if (d.startsWith("python")) tries.push(path.join(venv, "lib", d, ...tail));
  for (const f of tries) {
    if (await fs.stat(/*turbopackIgnore: true*/ f).then(() => true, () => false)) return f;
  }
  return null;
}

export async function listPresets(): Promise<Voice[]> {
  if (cache) return cache;
  const file = await presetsFile();
  if (!file) return [];
  const { presets = {} }: PresetFile = JSON.parse(await fs.readFile(/*turbopackIgnore: true*/ file, "utf8"));
  const list = Object.entries(presets).map(([name, v]): Voice => {
    const [gender = "", region = "", style = ""] = (v.description ?? "").split("·").map((s) => s.trim());
    return { id: `mau:${name}`, name, preset: true, gender, region, style, featured: v.featured ?? null };
  });
  // Giọng nổi bật lên đầu, giữ thứ tự còn lại.
  list.sort((a, b) => Number(a.featured == null) - Number(b.featured == null) || (a.featured ?? 0) - (b.featured ?? 0));
  return (cache = list);
}
