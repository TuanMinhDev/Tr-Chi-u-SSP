import { normalizeJoinCode } from "@/lib/joinCode";
import { badRequest, ok, route } from "@/server/http";
import { checkRoomCode } from "@/server/services/rooms";
import { requireUser } from "@/server/session";

/** Thành viên gõ mã phòng lúc tự tạo phòng: ?code=NOEL2026 → mã còn trống không */
export const GET = route(async (req) => {
  await requireUser();
  const code = normalizeJoinCode(req.nextUrl.searchParams.get("code") ?? "");
  if (!code) throw badRequest("Nhập mã phòng");
  return ok(await checkRoomCode(code));
});
