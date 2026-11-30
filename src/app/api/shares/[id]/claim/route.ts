import { formFields, formFiles, ok, parseId, readForm, route } from "@/server/http";
import { claimShare } from "@/server/services/shareReview";
import { requireUser } from "@/server/session";
import { claimSchema } from "@/server/validators/shares";

/**
 * Người nợ báo đã trả (multipart: amount + method [+ image]):
 * method=proof (chuyển khoản, kèm ảnh bill) · noProof (quên chụp bill) · cash (trả tiền mặt)
 */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser();
  const form = await readForm(req);
  const { amount, method } = claimSchema.parse(formFields(form));
  await claimShare(user, parseId(id), { amount, method, image: formFiles(form, "image")[0] ?? null });
  return ok(null);
});
