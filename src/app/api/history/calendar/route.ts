import { ok, route } from "@/server/http";
import { getDrinkCalendar } from "@/server/services/drinkCalendar";
import { requireUser } from "@/server/session";
import { drinkCalendarQuerySchema } from "@/server/validators/history";

/** ?userId=… (một người) &month=2026-11 (tháng mới nhất của trang) — lịch uống, mỗi trang 3 tháng */
export const GET = route(async (req) => {
  const user = await requireUser();
  const query = drinkCalendarQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  return ok(await getDrinkCalendar(user, query));
});
