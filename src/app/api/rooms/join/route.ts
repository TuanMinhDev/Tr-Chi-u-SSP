import { ok, readJson, route } from "@/server/http";
import { joinRoomByCode } from "@/server/services/roomJoin";
import { requireUser } from "@/server/session";
import { joinRoomSchema } from "@/server/validators/rooms";

/** Vào phòng bằng mã (người đã đăng ký nhưng chưa ở phòng nào) */
export const POST = route(async (req) => {
  const user = await requireUser();
  const { code } = await readJson(req, joinRoomSchema);
  return ok(await joinRoomByCode(user, code));
});
