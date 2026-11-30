import "server-only";
import { extractNumberField, extractStreamedItems } from "@/lib/partialJson";
import { StreamBrokenError } from "./failure";
import { withAnyKey } from "./keys";
import { BILL_PROMPT } from "./prompt";
import { streamJson } from "./providers";
import { normalizeItem, normalizeScan, rawItemSchema, ScanError, scanJsonSchema, type ScannedBill, type ScannedItem } from "./schema";

export type { ScannedBill, ScannedItem } from "./schema";

export type ScanOutcome = { ok: true; bill: ScannedBill; raw: unknown } | { ok: false; error: string };

/** Tiến độ khi AI đang đọc: tổng số dòng (nếu AI đã báo) + các dòng đã đọc xong */
export interface ScanProgress {
  itemCount: number | null;
  items: ScannedItem[];
}

/**
 * Đọc 1–6 ảnh của một đơn (Grab / đơn hàng nhóm / hoá đơn giấy) bằng AI (Gemini, dự phòng OpenRouter),
 * xoay vòng các key admin đã nhập: key hết lượt / sai thì ghi nhận rồi thử key kế tiếp. Có `onProgress` để hiện dần từng món.
 *
 * Không bao giờ ném lỗi: đọc hỏng thì trả `ok: false` kèm lý do, để hoá đơn nháp vẫn được tạo
 * (giữ ảnh) và người dùng nhập tay.
 */
export async function scanBill(images: Buffer[], onProgress?: (p: ScanProgress) => void): Promise<ScanOutcome> {
  try {
    const raw = await readWithAnyKey(images, onProgress);
    return { ok: true, bill: normalizeScan(raw), raw };
  } catch (err) {
    if (err instanceof ScanError || err instanceof StreamBrokenError) return { ok: false, error: err.message };
    console.error("[billScan]", err);
    return { ok: false, error: "AI không đọc được hoá đơn, bạn nhập tay giúp nhé" };
  }
}

async function readWithAnyKey(images: Buffer[], onProgress?: (p: ScanProgress) => void): Promise<unknown> {
  let sent = -1;
  const report = (text: string) => {
    if (!onProgress) return;
    const items = extractStreamedItems(text).map((raw) => normalizeItem(rawItemSchema.parse(raw)));
    // Chỉ báo khi có dòng mới hoặc vừa biết tổng số dòng (đỡ gửi trùng)
    const itemCount = extractNumberField(text, "itemCount");
    const signature = items.length * 1000 + (itemCount ?? 999);
    if (signature === sent) return;
    sent = signature;
    onProgress({ itemCount, items });
  };
  return withAnyKey((call) => streamJson(call, images, BILL_PROMPT, scanJsonSchema, report), "billScan");
}
