import { ok, route } from "@/server/http";
import { personSummary } from "@/server/services/historySummary";
import { requireUser } from "@/server/session";
import { historySummarySchema } from "@/server/validators/history";

/** ?userId=… — tổng kết một người: đã chụp, đã trả quán, đã trả / đã nhận, còn nợ */
export const GET = route(async (req) => {
  const user = await requireUser();
  const { userId } = historySummarySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  return ok(await personSummary(user, userId));
});
