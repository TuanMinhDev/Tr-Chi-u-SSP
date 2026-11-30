import { parseId, route } from "@/server/http";
import { imageResponse } from "@/server/services/images";
import { getRideImage } from "@/server/services/rides";
import { requireUser } from "@/server/session";

/** Ảnh hoá đơn xe — chỉ người xem được hoá đơn */
export const GET = route<{ id: string; imageId: string }>(async (_req, { id, imageId }) => {
  const user = await requireUser();
  return imageResponse(await getRideImage(user, parseId(id), parseId(imageId)));
});
