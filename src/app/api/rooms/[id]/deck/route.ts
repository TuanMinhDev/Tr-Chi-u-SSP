import { ok, parseId, readJson, route } from "@/server/http";
import { addCards, getDeck } from "@/server/services/draw/deck";
import { requireUser } from "@/server/session";
import { addCardsSchema } from "@/server/validators/draw";

/** Bộ bài của phòng bốc thăm */
export const GET = route<{ id: string }>(async (_req, { id }) => ok(await getDeck(await requireUser(), parseId(id))));

/** Thêm nhiều lá (gõ / chép / AI đã chọn) — chủ phòng hoặc admin */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser();
  const { contents } = await readJson(req, addCardsSchema);
  return ok(await addCards(user, parseId(id), contents), { status: 201 });
});
