import { ok, route } from "@/server/http";
import { listRooms } from "@/server/services/rooms";
import { requireUser } from "@/server/session";

/** Phòng của tôi (admin: mọi phòng đang hoạt động) */
export const GET = route(async () => ok(await listRooms(await requireUser())));
