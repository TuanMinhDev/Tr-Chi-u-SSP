import { ok, readJson, route } from "@/server/http";
import { remindDebtor } from "@/server/services/remind";
import { requireUser } from "@/server/session";
import { remindSchema } from "@/server/validators/shares";

/** Người trả quán bấm "Nhắc" một người còn nợ mình */
export const POST = route(async (req) => {
  const viewer = await requireUser();
  const { userId } = await readJson(req, remindSchema);
  return ok(await remindDebtor(viewer, userId));
});
