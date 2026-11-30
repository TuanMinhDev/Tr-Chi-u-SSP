import { ok, route } from "@/server/http";
import { getHistory } from "@/server/services/history";
import { requireUser } from "@/server/session";
import { historyQuerySchema } from "@/server/validators/history";

/** ?userId=… (lịch sử một người) &kind=all|scan|pay &before=ISO (trang cũ hơn) */
export const GET = route(async (req) => {
  const user = await requireUser();
  const query = historyQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  return ok(await getHistory(user, query));
});
