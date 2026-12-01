import { ok, parseId, readJson, route } from "@/server/http";
import { suggestCards } from "@/server/services/draw/ai";
import { requireUser } from "@/server/session";
import { suggestCardsSchema } from "@/server/validators/draw";

export const maxDuration = 60;

/** Nhờ AI viết gợi ý lá bài theo chủ đề (chưa thêm vào bộ — chủ phòng chọn rồi mới thêm) */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser();
  return ok(await suggestCards(user, parseId(id), await readJson(req, suggestCardsSchema)));
});
