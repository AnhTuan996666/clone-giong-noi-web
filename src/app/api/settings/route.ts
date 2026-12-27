import { guard, readJson } from "@/lib/server/http";
import { getSettings, setOutputDir } from "@/lib/server/settings";

export const GET = guard(async () => Response.json(getSettings()));

// { outputDir }: thư mục lưu audio mới.
export const PUT = guard(async (req) => {
  const { outputDir } = await readJson(req);
  return Response.json(setOutputDir(outputDir));
});
