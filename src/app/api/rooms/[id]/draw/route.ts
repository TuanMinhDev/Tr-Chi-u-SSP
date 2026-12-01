import { ok, parseId, route } from "@/server/http";
import { startDrawGame } from "@/server/services/draw/actions";
import { getDrawState } from "@/server/services/draw/state";
import { requireUser } from "@/server/session";

export const dynamic = "force-dynamic";

/** Trạng thái bàn bốc thăm (trình duyệt hỏi lại mỗi 1,5 giây) */
export const GET = route<{ id: string }>(async (_req, { id }) => ok(await getDrawState(await requireUser(), parseId(id))));

/** Bắt đầu ván mới: trộn bộ bài, người bấm đi trước */
export const POST = route<{ id: string }>(async (_req, { id }) => ok(await startDrawGame(await requireUser(), parseId(id))));
