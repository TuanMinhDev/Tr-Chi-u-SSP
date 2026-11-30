import { ok, route } from "@/server/http";
import { livePulse } from "@/server/services/live";
import { requireUser } from "@/server/session";

/** Nhịp cập nhật trực tiếp: máy đang mở app hỏi vài giây một lần, có gì mới thì tải lại (xem LiveSync) */
export const GET = route(async () => ok(await livePulse(await requireUser()), { headers: { "Cache-Control": "no-store" } }));
