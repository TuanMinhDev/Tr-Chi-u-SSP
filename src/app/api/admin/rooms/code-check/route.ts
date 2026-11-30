import { normalizeJoinCode } from "@/lib/joinCode";
import { badRequest, ok, route } from "@/server/http";
import { checkRoomCode } from "@/server/services/rooms";
import { requireAdmin } from "@/server/session";

/** Admin gõ mã phòng: ?code=KD01&roomId=3 (roomId = phòng đang sửa, bỏ qua khi tạo mới) */
export const GET = route(async (req) => {
  await requireAdmin();
  const params = req.nextUrl.searchParams;
  const code = normalizeJoinCode(params.get("code") ?? "");
  if (!code) throw badRequest("Nhập mã phòng");
  const roomId = Number(params.get("roomId")) || undefined;
  return ok(await checkRoomCode(code, roomId));
});
