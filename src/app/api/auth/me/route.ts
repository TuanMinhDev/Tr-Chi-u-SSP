import { ok, route } from "@/server/http";
import { toMe } from "@/server/services/users";
import { requireSession } from "@/server/session";

export const GET = route(async () => ok(toMe(await requireSession())));
