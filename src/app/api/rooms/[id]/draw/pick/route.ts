import { ok, parseId, route } from "@/server/http";
import { drawCard } from "@/server/services/draw/actions";
import { requireUser } from "@/server/session";

/** Bốc một lá (chỉ người đang tới lượt); lượt tự chuyển sang người kế */
export const POST = route<{ id: string }>(async (_req, { id }) => ok(await drawCard(await requireUser(), parseId(id))));
