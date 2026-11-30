import { ok, readJson, route } from "@/server/http";
import { reorderAiKeys } from "@/server/services/aiKeys";
import { requireAdmin } from "@/server/session";
import { reorderAiKeysSchema } from "@/server/validators/ai";

/** Đổi thứ tự ưu tiên dùng key */
export const PUT = route(async (req) => {
  await requireAdmin();
  const { ids } = await readJson(req, reorderAiKeysSchema);
  await reorderAiKeys(ids);
  return ok(null);
});
