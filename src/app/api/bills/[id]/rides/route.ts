import { formFiles, ok, parseId, readForm, route } from "@/server/http";
import { addRide } from "@/server/services/rides";
import { requireUser } from "@/server/session";

/** Chụp hoá đơn xe: lưu ảnh + AI đọc số tiền. Trả { imageId, name, amount, error } để thêm vào form */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser();
  const [image] = formFiles(await readForm(req), "image");
  return ok(await addRide(user, parseId(id), image ?? null));
});
