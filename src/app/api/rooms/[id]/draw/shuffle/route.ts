import { ok, parseId, route } from "@/server/http";
import { shuffleDeck } from "@/server/services/draw/actions";
import { requireUser } from "@/server/session";

/** Xáo các lá còn lại (chỉ người đang tới lượt) */
export const POST = route<{ id: string }>(async (_req, { id }) => ok(await shuffleDeck(await requireUser(), parseId(id))));
