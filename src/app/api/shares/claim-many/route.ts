import { formFields, formFiles, ok, readForm, route } from "@/server/http";
import { claimManyShares } from "@/server/services/shareReview";
import { requireUser } from "@/server/session";
import { claimManySchema } from "@/server/validators/shares";

/**
 * Trả gộp mọi khoản đang nợ cùng một người (multipart: shareIds "12,15" + method [+ image]).
 * Mỗi khoản được báo đúng phần còn nợ; người nhận vẫn duyệt từng hoá đơn.
 */
export const POST = route(async (req) => {
  const user = await requireUser();
  const form = await readForm(req);
  const { shareIds, method } = claimManySchema.parse(formFields(form));
  return ok(await claimManyShares(user, shareIds, { method, image: formFiles(form, "image")[0] ?? null }));
});
