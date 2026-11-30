import "server-only";
import { z } from "zod";
import { StreamBrokenError } from "./failure";
import { withAnyKey } from "./keys";
import { generateJson } from "./providers";
import { ScanError } from "./schema";

const RIDE_PROMPT = `Ảnh là hoá đơn / màn hình chuyến xe ở Việt Nam (GrabBike, GrabCar, Be, Xanh SM, taxi...).
Trả JSON:
- service: tên dịch vụ ngắn gọn, vd "GrabCar", "GrabBike", "Be Car", "Xanh SM", "Taxi". Không rõ thì "Xe".
- amount: số tiền KHÁCH THỰC TRẢ cho chuyến (sau khuyến mãi, gồm phí), số nguyên tính bằng đồng.
  "56.000₫", "56,000", "56k" đều là 56000. Không thấy số tiền thì 0.
- from, to: điểm đón / điểm đến ngắn gọn nếu có, không có thì "".`;

const rideJsonSchema = {
  type: "object",
  properties: {
    service: { type: "string" },
    amount: { type: "number" },
    from: { type: "string" },
    to: { type: "string" },
  },
  required: ["service", "amount", "from", "to"],
  propertyOrdering: ["service", "amount", "from", "to"],
};

const rawRideSchema = z.object({
  service: z.string().catch("Xe"),
  amount: z.number().catch(0),
  from: z.string().catch(""),
  to: z.string().catch(""),
});

export type RideScan = { ok: true; name: string; amount: number } | { ok: false; error: string };

/** Đọc số tiền + tên dịch vụ trên ảnh hoá đơn xe. Không ném lỗi: đọc hỏng thì để người dùng nhập tay. */
export async function scanRide(image: Buffer): Promise<RideScan> {
  try {
    const raw = await withAnyKey((call) => generateJson(call, [image], RIDE_PROMPT, rideJsonSchema), "rideScan");
    const ride = rawRideSchema.parse(raw);
    const service = ride.service.trim().slice(0, 40) || "Xe";
    const route = ride.to.trim() ? ` tới ${ride.to.trim().slice(0, 40)}` : "";
    return { ok: true, name: `${service}${route}`.slice(0, 100), amount: Math.max(0, Math.round(ride.amount)) };
  } catch (err) {
    if (err instanceof ScanError || err instanceof StreamBrokenError) return { ok: false, error: err.message };
    console.error("[rideScan]", err);
    return { ok: false, error: "AI không đọc được hoá đơn xe, bạn nhập số tiền giúp nhé" };
  }
}
