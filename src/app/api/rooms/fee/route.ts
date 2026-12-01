import { ok, route } from "@/server/http";
import { roomFeeQuote } from "@/server/services/roomFee";
import { requireUser } from "@/server/session";

/** Phí mở phòng hiện tại + tài khoản nhận — hiện trong form tạo phòng */
export const GET = route(async () => {
  await requireUser();
  return ok(await roomFeeQuote());
});
