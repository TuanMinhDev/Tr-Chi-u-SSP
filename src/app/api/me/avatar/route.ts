import { ok, readJson, route } from "@/server/http";
import { updateAvatar } from "@/server/services/users";
import { requireUser } from "@/server/session";
import { updateAvatarSchema } from "@/server/validators/avatar";

/** Đổi avatar nhân vật của chính mình */
export const PUT = route(async (req) => {
  const user = await requireUser();
  return ok(await updateAvatar(user, await readJson(req, updateAvatarSchema)));
});
