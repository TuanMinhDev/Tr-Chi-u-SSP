import { ok, parseId, readJson, route } from "@/server/http";
import { deleteCard, updateCard } from "@/server/services/draw/deck";
import { requireUser } from "@/server/session";
import { updateCardSchema } from "@/server/validators/draw";

/** Sửa nội dung một lá */
export const PATCH = route<{ id: string; cardId: string }>(async (req, { id, cardId }) => {
  const user = await requireUser();
  const { content } = await readJson(req, updateCardSchema);
  return ok(await updateCard(user, parseId(id), parseId(cardId), content));
});

/** Xoá một lá */
export const DELETE = route<{ id: string; cardId: string }>(async (_req, { id, cardId }) =>
  ok(await deleteCard(await requireUser(), parseId(id), parseId(cardId))),
);
