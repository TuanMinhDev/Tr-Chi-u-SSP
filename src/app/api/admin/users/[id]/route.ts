import { ok, parseId, readJson, route } from "@/server/http";
import { updateUser } from "@/server/services/users";
import { requireAdmin } from "@/server/session";
import { updateUserSchema } from "@/server/validators/users";

/** Sửa tên / quyền, khoá / mở khoá */
export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const admin = await requireAdmin();
  await updateUser(admin, parseId(id), await readJson(req, updateUserSchema));
  return ok(null);
});
