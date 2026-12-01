import { ok, parseId, route } from "@/server/http";
import { endDrawGame } from "@/server/services/draw/actions";
import { requireUser } from "@/server/session";

/** Kết thúc ván sớm (chủ phòng, admin, hoặc người bắt đầu ván) */
export const POST = route<{ id: string }>(async (_req, { id }) => ok(await endDrawGame(await requireUser(), parseId(id))));
