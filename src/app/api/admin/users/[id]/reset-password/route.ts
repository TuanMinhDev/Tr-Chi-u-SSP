import { ok, parseId, readJson, route } from "@/server/http";
import { resetPassword } from "@/server/services/users";
import { requireAdmin } from "@/server/session";
import { resetPasswordSchema } from "@/server/validators/users";

/** Đặt mật khẩu tạm — người dùng bị bắt đổi ở lần đăng nhập kế tiếp */
export const POST = route<{ id: string }>(async (req, { id }) => {
  await requireAdmin();
  const { password } = await readJson(req, resetPasswordSchema);
  await resetPassword(parseId(id), password);
  return ok(null);
});
