import { ok, parseId, readJson, route } from "@/server/http";
import { getWheel } from "@/server/services/wheel";
import { addWheelEntry } from "@/server/services/wheelActions";
import { requireUser } from "@/server/session";
import { wheelEntrySchema } from "@/server/validators/wheel";

type Params = { id: string };

/** Vòng quay ý kiến của phòng — trình duyệt hỏi lại liên tục để thấy ý kiến / lần quay mới */
export const GET = route<Params>(async (_req, { id }) => ok(await getWheel(await requireUser(), parseId(id))));

/** Thêm ý kiến { text } — trả lại cả vòng quay */
export const POST = route<Params>(async (req, { id }) => {
  const user = await requireUser();
  return ok(await addWheelEntry(user, parseId(id), await readJson(req, wheelEntrySchema)), { status: 201 });
});
