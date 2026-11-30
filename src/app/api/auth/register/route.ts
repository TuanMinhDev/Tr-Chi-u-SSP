import { ok, readJson, route } from "@/server/http";
import { register } from "@/server/services/auth";
import { toMe } from "@/server/services/users";
import { createSession } from "@/server/session";
import { registerSchema } from "@/server/validators/auth";

/** Tự đăng ký: Họ tên, biệt danh, SĐT, ngân hàng + STK, mật khẩu → đăng nhập luôn */
export const POST = route(async (req) => {
  const user = await register(await readJson(req, registerSchema));
  await createSession(user);
  return ok(toMe(user), { status: 201 });
});
