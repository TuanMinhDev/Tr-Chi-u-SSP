import { ok, parseId, readJson, route } from "@/server/http";
import { setRoomMembers } from "@/server/services/rooms";
import { requireAdmin } from "@/server/session";
import { roomMembersSchema } from "@/server/validators/rooms";

/** Đặt lại danh sách thành viên phòng */
export const PUT = route<{ id: string }>(async (req, { id }) => {
  await requireAdmin();
  const { memberIds } = await readJson(req, roomMembersSchema);
  await setRoomMembers(parseId(id), memberIds);
  return ok(null);
});
