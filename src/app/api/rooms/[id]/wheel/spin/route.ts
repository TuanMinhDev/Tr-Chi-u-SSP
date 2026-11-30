import { ok, parseId, route } from "@/server/http";
import { spinWheel } from "@/server/services/wheelActions";
import { requireUser } from "@/server/session";

/** Quay — máy chủ chọn ý kiến trúng, trả lại cả vòng quay (lần quay mới nằm cuối `spins`) */
export const POST = route<{ id: string }>(async (_req, { id }) => ok(await spinWheel(await requireUser(), parseId(id))));
