import { ok, parseId, route } from "@/server/http";
import { kickMember } from "@/server/services/roomOwner";
import { requireUser } from "@/server/session";

/** Chủ phòng (hoặc admin) mời một người ra khỏi phòng */
export const DELETE = route<{ id: string; userId: string }>(async (_req, { id, userId }) =>
  ok(await kickMember(await requireUser(), parseId(id), parseId(userId))),
);
