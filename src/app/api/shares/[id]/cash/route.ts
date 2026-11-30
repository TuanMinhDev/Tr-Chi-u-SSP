import { ok, parseId, route } from "@/server/http";
import { confirmShare } from "@/server/services/shareReview";
import { requireUser } from "@/server/session";

/** Người trả quán ghi nhận đã nhận tiền mặt trực tiếp (người nợ chưa bấm báo) */
export const POST = route<{ id: string }>(async (_req, { id }) => {
  await confirmShare(await requireUser(), parseId(id), true);
  return ok(null);
});
