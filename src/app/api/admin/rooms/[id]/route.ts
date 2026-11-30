import { ok, parseId, readJson, route } from "@/server/http";
import { updateRoom } from "@/server/services/rooms";
import { requireAdmin } from "@/server/session";
import { updateRoomSchema } from "@/server/validators/rooms";

/** Sửa tên / mô tả, lưu trữ / mở lại phòng */
export const PATCH = route<{ id: string }>(async (req, { id }) => {
  await requireAdmin();
  await updateRoom(parseId(id), await readJson(req, updateRoomSchema));
  return ok(null);
});
