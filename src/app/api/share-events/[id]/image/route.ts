import { parseId, route } from "@/server/http";
import { getShareEventImage } from "@/server/services/bills";
import { imageResponse } from "@/server/services/images";
import { requireUser } from "@/server/session";

/** Ảnh bill chuyển khoản / ảnh admin đính kèm trong lịch sử khoản */
export const GET = route<{ id: string }>(async (_req, { id }) => {
  const user = await requireUser();
  return imageResponse(await getShareEventImage(user, parseId(id)));
});
