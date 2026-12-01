import { ok, parseId, readJson, route } from "@/server/http";
import { suggestCards } from "@/server/services/draw/ai";
import { requireUser } from "@/server/session";
import { suggestCardsSchema } from "@/server/validators/draw";

// Không đặt maxDuration riêng: dùng giới hạn mặc định của project như đọc hoá đơn (trước đây 60 giây làm cắt ngang khi Gemini chậm)

/** Nhờ AI viết gợi ý lá bài theo chủ đề (chưa thêm vào bộ — chủ phòng chọn rồi mới thêm) */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser();
  return ok(await suggestCards(user, parseId(id), await readJson(req, suggestCardsSchema)));
});
