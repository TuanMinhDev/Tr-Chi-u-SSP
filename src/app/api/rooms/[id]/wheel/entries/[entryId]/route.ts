import { ok, parseId, route } from "@/server/http";
import { removeWheelEntry } from "@/server/services/wheelActions";
import { requireUser } from "@/server/session";

/** Bỏ một ý kiến khỏi vòng (người nhập hoặc admin) */
export const DELETE = route<{ id: string; entryId: string }>(async (_req, { id, entryId }) =>
  ok(await removeWheelEntry(await requireUser(), parseId(id), parseId(entryId))),
);
