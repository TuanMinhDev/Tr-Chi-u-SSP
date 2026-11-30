import { ok, route } from "@/server/http";
import { autoConfirmIfDue } from "@/server/services/autoConfirm";
import { listNotifications } from "@/server/services/notifications";
import { requireUser } from "@/server/session";

export const GET = route(async () => {
  const user = await requireUser();
  await autoConfirmIfDue();
  return ok(await listNotifications(user.id));
});
