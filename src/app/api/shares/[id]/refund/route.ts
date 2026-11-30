import { ok, parseId, route } from "@/server/http";
import { refundShare } from "@/server/services/shareReview";
import { requireUser } from "@/server/session";

/** Người trả quán đã hoàn phần trả thừa */
export const POST = route<{ id: string }>(async (_req, { id }) => {
  await refundShare(await requireUser(), parseId(id));
  return ok(null);
});
