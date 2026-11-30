import { ok, route } from "@/server/http";
import { historyPeople } from "@/server/services/historySummary";
import { requireUser } from "@/server/session";

/** Những người chọn được ở màn Lịch sử (tôi + người cùng phòng) */
export const GET = route(async () => ok(await historyPeople(await requireUser())));
