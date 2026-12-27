import { readJson, route } from "@/lib/server/http";
import { getSettings, setOutputDir } from "@/lib/server/settings";

export const GET = route(() => getSettings());

// { outputDir }: thư mục lưu audio mới.
export const PUT = route(async (req) => setOutputDir((await readJson(req)).outputDir));
