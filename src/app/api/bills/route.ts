import { z } from "zod";
import { ok, readJson, route } from "@/server/http";
import { createManualBill, listBills } from "@/server/services/bills";
import { requireUser } from "@/server/session";

/** ?roomId=… để lọc theo phòng */
export const GET = route(async (req) => {
  const user = await requireUser();
  const roomId = Number(req.nextUrl.searchParams.get("roomId")) || undefined;
  return ok(await listBills(user, roomId));
});

const createSchema = z.object({ roomId: z.number().int().positive("Chọn phòng") });

/** Tạo hoá đơn nháp trống để nhập tay */
export const POST = route(async (req) => {
  const user = await requireUser();
  const { roomId } = await readJson(req, createSchema);
  return ok(await createManualBill(user, roomId), { status: 201 });
});
