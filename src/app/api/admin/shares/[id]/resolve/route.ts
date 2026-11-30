import { formFields, formFiles, ok, parseId, readForm, route } from "@/server/http";
import { resolveShare } from "@/server/services/disputes";
import { requireAdmin } from "@/server/session";
import { resolveSchema } from "@/server/validators/shares";

/** Admin xử lý khoản (multipart): tổng số tiền thực nhận + lý do + ảnh (tuỳ chọn) */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const admin = await requireAdmin();
  const form = await readForm(req);
  const { paidAmount, reason } = resolveSchema.parse(formFields(form));
  await resolveShare(admin, parseId(id), { paidAmount, reason, image: formFiles(form, "image")[0] ?? null });
  return ok(null);
});
