import { ok, parseId, route } from "@/server/http";
import { newWheelRound } from "@/server/services/wheelActions";
import { requireUser } from "@/server/session";

/** Vòng mới: xoá các ý kiến khỏi vòng, lịch sử quay chuyển sang "vòng trước" */
export const POST = route<{ id: string }>(async (_req, { id }) => ok(await newWheelRound(await requireUser(), parseId(id))));
