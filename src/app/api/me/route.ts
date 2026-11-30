import { ok, readJson, route } from "@/server/http";
import { updateMe } from "@/server/services/users";
import { requireUser } from "@/server/session";
import { updateMeSchema } from "@/server/validators/users";

/** Sửa tên + tài khoản ngân hàng nhận tiền của chính mình */
export const PUT = route(async (req) => {
  const user = await requireUser();
  return ok(await updateMe(user, await readJson(req, updateMeSchema)));
});
