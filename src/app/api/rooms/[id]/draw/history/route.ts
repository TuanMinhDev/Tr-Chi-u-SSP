import { ok, parseId, route } from "@/server/http";
import { getDrawHistory } from "@/server/services/draw/history";
import { requireUser } from "@/server/session";
import { drawHistoryQuerySchema } from "@/server/validators/draw";

export const dynamic = "force-dynamic";

/** Lịch sử bốc: ?gameId= (bỏ trống = ván gần nhất) — ai bốc lá gì, theo lượt và theo người */
export const GET = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser();
  const { gameId } = drawHistoryQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  return ok(await getDrawHistory(user, parseId(id), gameId));
});
