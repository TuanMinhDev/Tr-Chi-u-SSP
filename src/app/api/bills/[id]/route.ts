import { ok, parseId, readJson, route } from "@/server/http";
import { saveDraft } from "@/server/services/billSave";
import { deleteBill, getBillDetail } from "@/server/services/bills";
import { requireUser } from "@/server/session";
import { billPayloadSchema } from "@/server/validators/bills";

type Params = { id: string };

export const GET = route<Params>(async (_req, { id }) => ok(await getBillDetail(await requireUser(), parseId(id))));

/** Lưu nháp */
export const PUT = route<Params>(async (req, { id }) => {
  const user = await requireUser();
  return ok(await saveDraft(user, parseId(id), await readJson(req, billPayloadSchema)));
});

export const DELETE = route<Params>(async (_req, { id }) => {
  await deleteBill(await requireUser(), parseId(id));
  return ok(null);
});
