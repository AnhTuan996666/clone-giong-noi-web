import { route } from "@/lib/server/http";
import { openFolder } from "@/lib/server/settings";

// Mở thư mục lưu audio trong Explorer.
export const POST = route(() => openFolder());
