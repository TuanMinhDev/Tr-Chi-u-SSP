import { ok, parseId, route } from "@/server/http";
import { confirmShare } from "@/server/services/shareReview";
import { requireUser } from "@/server/session";

/** Người trả xác nhận "Đã nhận" */
export const POST = route<{ id: string }>(async (_req, { id }) => {
  await confirmShare(await requireUser(), parseId(id));
  return ok(null);
});
