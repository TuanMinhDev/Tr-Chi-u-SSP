import { ok, parseId, readJson, route } from "@/server/http";
import { setRoomOwner } from "@/server/services/roomOwner";
import { requireAdmin } from "@/server/session";
import { roomOwnerSchema } from "@/server/validators/rooms";

/** Admin phong một người trong phòng làm chủ phòng */
export const PUT = route<{ id: string }>(async (req, { id }) => {
  await requireAdmin();
  const { userId } = await readJson(req, roomOwnerSchema);
  return ok(await setRoomOwner(parseId(id), userId));
});
