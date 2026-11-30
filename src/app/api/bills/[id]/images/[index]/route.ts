import { parseId, route } from "@/server/http";
import { getBillImage } from "@/server/services/bills";
import { imageResponse } from "@/server/services/images";
import { requireUser } from "@/server/session";

/** Ảnh thứ index (0–5) của hoá đơn — chỉ người xem được hoá đơn */
export const GET = route<{ id: string; index: string }>(async (_req, { id, index }) => {
  const user = await requireUser();
  return imageResponse(await getBillImage(user, parseId(id), Math.max(0, Number(index) || 0)));
});
