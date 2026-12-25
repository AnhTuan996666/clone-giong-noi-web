import fs from "node:fs/promises";
import path from "node:path";
import { ROOT } from "./paths";

// Danh sách giọng mẫu đi kèm thư viện vieneu. Đọc thẳng file để không phải nạp model.
let cache;

async function presetsFile() {
  const venv = path.join(/*turbopackIgnore: true*/ ROOT, ".venv");
  const tail = ["site-packages", "vieneu", "assets", "voices_v3_turbo.json"];
  const tries = [path.join(venv, "Lib", ...tail)];
  const lib = await fs.readdir(/*turbopackIgnore: true*/ path.join(venv, "lib")).catch(() => []);
  for (const d of lib) if (d.startsWith("python")) tries.push(path.join(venv, "lib", d, ...tail));
  for (const f of tries) {
    if (await fs.stat(/*turbopackIgnore: true*/ f).then(() => true, () => false)) return f;
  }
  return null;
}

export async function listPresets() {
  if (cache) return cache;
  const file = await presetsFile();
  if (!file) return [];
  const { presets = {} } = JSON.parse(await fs.readFile(/*turbopackIgnore: true*/ file, "utf8"));
  const list = Object.entries(presets).map(([name, v]) => {
    const [gender = "", region = "", style = ""] = (v.description ?? "").split("·").map((s) => s.trim());
    return { id: `mau:${name}`, name, preset: true, gender, region, style, featured: v.featured ?? null };
  });
  // Giọng nổi bật lên đầu, giữ thứ tự còn lại.
  list.sort((a, b) => (a.featured == null) - (b.featured == null) || (a.featured ?? 0) - (b.featured ?? 0));
  return (cache = list);
}
