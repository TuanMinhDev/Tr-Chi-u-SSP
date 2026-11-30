import { ok, route } from "@/server/http";
import { drinkSummary } from "@/server/services/drinkHistory";
import { requireUser } from "@/server/session";
import { historySummarySchema } from "@/server/validators/history";

/** ?userId=… — tổng kết uống của một người: số ngày, số phần, tổng tiền, món hay uống nhất */
export const GET = route(async (req) => {
  const user = await requireUser();
  const { userId } = historySummarySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  return ok(await drinkSummary(user, userId));
});
