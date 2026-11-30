import { ok, parseId, route } from "@/server/http";
import { getRoom } from "@/server/services/rooms";
import { requireUser } from "@/server/session";

export const GET = route<{ id: string }>(async (_req, { id }) => ok(await getRoom(await requireUser(), parseId(id))));
