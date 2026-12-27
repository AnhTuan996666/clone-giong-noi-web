import { route } from "@/lib/server/http";
import { pickFolder } from "@/lib/server/settings";

// Mở hộp thoại chọn thư mục trên máy này, trả { path } (null nếu bấm Huỷ). Chưa lưu gì.
export const POST = route(async () => ({ path: await pickFolder() }));
