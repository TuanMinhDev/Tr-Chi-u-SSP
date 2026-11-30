import { ok, route } from "@/server/http";
import { lookupRoomByCode } from "@/server/services/roomJoin";
import { normalizeJoinCode } from "@/lib/joinCode";

/** Xem trước mã phòng lúc đăng ký (chưa đăng nhập): trả tên phòng + số người */
export const GET = route(async (req) => ok(await lookupRoomByCode(normalizeJoinCode(req.nextUrl.searchParams.get("code") ?? ""))));
