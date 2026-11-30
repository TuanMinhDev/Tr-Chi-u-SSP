import { ok, readJson, route } from "@/server/http";
import { changePassword } from "@/server/services/auth";
import { toMe } from "@/server/services/users";
import { createSession, requireSession } from "@/server/session";
import { changePasswordSchema } from "@/server/validators/auth";

export const POST = route(async (req) => {
  const user = await requireSession();
  const updated = await changePassword(user, await readJson(req, changePasswordSchema));
  // tokenVersion đã tăng: cấp phiên mới cho máy này, các máy khác bị đăng xuất
  await createSession(updated);
  return ok(toMe(updated));
});
