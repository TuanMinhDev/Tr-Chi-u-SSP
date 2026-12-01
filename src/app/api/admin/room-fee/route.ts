import { ok, readJson, route } from "@/server/http";
import { roomFeeQuote, setRoomFee } from "@/server/services/roomFee";
import { requireAdmin } from "@/server/session";
import { roomFeeSchema } from "@/server/validators/rooms";

/** Phí mở phòng khi thành viên tự tạo phòng (0 = miễn phí) + tài khoản nhận phí */
export const GET = route(async () => {
  await requireAdmin();
  return ok(await roomFeeQuote());
});

export const PUT = route(async (req) => {
  await requireAdmin();
  const { amount } = await readJson(req, roomFeeSchema);
  return ok(await setRoomFee(amount));
});
