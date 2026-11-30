import { ok, readJson, route } from "@/server/http";
import { adminListRooms, createRoom } from "@/server/services/rooms";
import { requireAdmin } from "@/server/session";
import { createRoomSchema } from "@/server/validators/rooms";

/** Mọi phòng, kể cả phòng đã lưu trữ */
export const GET = route(async () => ok(await adminListRooms(await requireAdmin())));

/** Tạo phòng — chỉ admin */
export const POST = route(async (req) => {
  const admin = await requireAdmin();
  return ok(await createRoom(admin, await readJson(req, createRoomSchema)), { status: 201 });
});
