import { ok, route } from "@/server/http";
import { listPeople } from "@/server/services/people";
import { requireUser } from "@/server/session";

/** Tên + avatar những người cùng phòng (để vẽ avatar ở mọi màn) */
export const GET = route(async () => ok(await listPeople(await requireUser())));
