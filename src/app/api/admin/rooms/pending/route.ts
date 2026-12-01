import { ok, route } from "@/server/http";
import { listPendingRooms } from "@/server/services/roomFee";
import { requireAdmin } from "@/server/session";

/** Phòng thành viên tạo đang chờ xác nhận phí mở phòng */
export const GET = route(async () => {
  await requireAdmin();
  return ok(await listPendingRooms());
});
