import { ok, parseId, readJson, route } from "@/server/http";
import { sendBill } from "@/server/services/billSave";
import { requireUser } from "@/server/session";
import { billPayloadSchema } from "@/server/validators/bills";

/** Lưu + chốt & gửi cho mọi người */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser();
  return ok(await sendBill(user, parseId(id), await readJson(req, billPayloadSchema)));
});
