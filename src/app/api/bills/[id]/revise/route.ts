import { ok, parseId, readJson, route } from "@/server/http";
import { reviseBill } from "@/server/services/billRevise";
import { requireAdmin } from "@/server/session";
import { reviseBillSchema } from "@/server/validators/bills";

/** Admin sửa hoá đơn đã gửi → tính lại tiền + nợ của từng người */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const admin = await requireAdmin();
  const { payload, reason } = await readJson(req, reviseBillSchema);
  return ok(await reviseBill(admin, parseId(id), payload, reason));
});
