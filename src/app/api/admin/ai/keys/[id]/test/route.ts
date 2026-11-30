import { ok, parseId, route } from "@/server/http";
import { testAiKey } from "@/server/services/aiKeys";
import { requireAdmin } from "@/server/session";

/** Thử key với model đang chọn */
export const POST = route<{ id: string }>(async (_req, { id }) => {
  await requireAdmin();
  return ok(await testAiKey(parseId(id)));
});
