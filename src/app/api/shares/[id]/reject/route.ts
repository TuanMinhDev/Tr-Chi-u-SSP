import { ok, parseId, readJson, route } from "@/server/http";
import { rejectShare } from "@/server/services/shareReview";
import { requireUser } from "@/server/session";
import { rejectSchema } from "@/server/validators/shares";

/** Người trả quán báo "Chưa nhận được" (+ lý do) → mâu thuẫn, admin được báo */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser();
  const { reason } = await readJson(req, rejectSchema);
  await rejectShare(user, parseId(id), reason);
  return ok(null);
});
