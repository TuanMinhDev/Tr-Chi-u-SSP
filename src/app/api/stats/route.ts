import { ok, route } from "@/server/http";
import { getStats } from "@/server/services/stats";
import { requireUser } from "@/server/session";
import { statsQuerySchema } from "@/server/validators/stats";

/** ?period=2026-11 (tháng) | 2026 (năm) &userId=… (một người, không có = cả nhóm) */
export const GET = route(async (req) => {
  const user = await requireUser();
  const query = statsQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  return ok(await getStats(user, query));
});
