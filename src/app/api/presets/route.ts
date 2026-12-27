import { guard } from "@/lib/server/http";
import { listPresets } from "@/lib/server/presets";

export const GET = guard(async () => Response.json(await listPresets()));
