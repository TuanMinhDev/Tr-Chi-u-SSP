import { ok, parseId, readJson, route } from "@/server/http";
import { deleteAiKey, updateAiKey } from "@/server/services/aiKeys";
import { requireAdmin } from "@/server/session";
import { updateAiKeySchema } from "@/server/validators/ai";

type Params = { id: string };

/** Đổi tên, bật / tắt, dùng lại key đang nghỉ */
export const PATCH = route<Params>(async (req, { id }) => {
  await requireAdmin();
  await updateAiKey(parseId(id), await readJson(req, updateAiKeySchema));
  return ok(null);
});

export const DELETE = route<Params>(async (_req, { id }) => {
  await requireAdmin();
  await deleteAiKey(parseId(id));
  return ok(null);
});
