import { route } from "@/lib/server/http";
import { listPresets } from "@/lib/server/presets";

export const GET = route(() => listPresets());
