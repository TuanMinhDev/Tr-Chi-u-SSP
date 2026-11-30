import { ok, route } from "@/server/http";
import { adminListUsers } from "@/server/services/users";
import { requireAdmin } from "@/server/session";

/** Mọi tài khoản (mọi người tự đăng ký; admin khoá / mở khoá, đặt lại mật khẩu, đổi quyền) */
export const GET = route(async () => {
  await requireAdmin();
  return ok(await adminListUsers());
});
