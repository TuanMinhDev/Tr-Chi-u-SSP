import { ok, readJson, route } from "@/server/http";
import { login } from "@/server/services/auth";
import { toMe } from "@/server/services/users";
import { createSession } from "@/server/session";
import { loginSchema } from "@/server/validators/auth";

export const POST = route(async (req) => {
  const user = await login(await readJson(req, loginSchema));
  await createSession(user);
  return ok(toMe(user));
});
