import { z } from "zod";
import { ok, readJson, route } from "@/server/http";
import { markRead } from "@/server/services/notifications";
import { requireUser } from "@/server/session";

const schema = z.object({ id: z.number().int().positive().optional() });

/** Đánh dấu đã đọc: { id } cho 1 thông báo, {} cho tất cả */
export const POST = route(async (req) => {
  const user = await requireUser();
  const { id } = await readJson(req, schema);
  await markRead(user.id, id);
  return ok(null);
});
