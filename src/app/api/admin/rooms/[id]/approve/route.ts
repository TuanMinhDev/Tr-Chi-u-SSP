import { ok, parseId, route } from "@/server/http";
import { approveRoom } from "@/server/services/roomFee";
import { requireAdmin } from "@/server/session";

/** Admin xác nhận đã nhận phí (hoặc mở miễn phí) → phòng mở */
export const POST = route<{ id: string }>(async (_req, { id }) => {
  await requireAdmin();
  await approveRoom(parseId(id));
  return ok(null);
});
