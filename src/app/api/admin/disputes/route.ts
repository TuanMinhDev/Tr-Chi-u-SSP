import { ok, route } from "@/server/http";
import { listDisputes } from "@/server/services/disputes";
import { requireAdmin } from "@/server/session";

/** Các khoản đang mâu thuẫn cần admin xử lý */
export const GET = route(async () => {
  await requireAdmin();
  return ok(await listDisputes());
});
