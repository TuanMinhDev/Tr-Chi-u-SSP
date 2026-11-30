import { ok, route } from "@/server/http";
import { getDrinkHistory } from "@/server/services/drinkHistory";
import { requireUser } from "@/server/session";
import { drinkHistoryQuerySchema } from "@/server/validators/history";

/** ?userId=… (một người) &before=2026-11-20 (trang cũ hơn) — ai uống gì mỗi ngày, mỗi trang 7 ngày */
export const GET = route(async (req) => {
  const user = await requireUser();
  const query = drinkHistoryQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  return ok(await getDrinkHistory(user, query));
});
