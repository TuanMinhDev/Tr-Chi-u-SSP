import { ok, readJson, route } from "@/server/http";
import { setRoomFeeAccount } from "@/server/services/roomFee";
import { requireAdmin } from "@/server/session";
import { roomFeeAccountSchema } from "@/server/validators/rooms";

/** Admin đổi tài khoản nhận phí mở phòng */
export const PUT = route(async (req) => {
  await requireAdmin();
  return ok(await setRoomFeeAccount(await readJson(req, roomFeeAccountSchema)));
});
