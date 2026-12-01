import { ok, readJson, route } from "@/server/http";
import { createRoomAsMember } from "@/server/services/roomFee";
import { listRooms } from "@/server/services/rooms";
import { requireUser } from "@/server/session";
import { memberCreateRoomSchema } from "@/server/validators/rooms";

/** Phòng của tôi (admin: mọi phòng đang hoạt động) */
export const GET = route(async () => ok(await listRooms(await requireUser())));

/** Thành viên tự tạo phòng (chia tiền / bốc thăm) — có phí mở phòng thì phòng chờ admin xác nhận */
export const POST = route(async (req) => {
  const user = await requireUser();
  return ok(await createRoomAsMember(user, await readJson(req, memberCreateRoomSchema)), { status: 201 });
});
