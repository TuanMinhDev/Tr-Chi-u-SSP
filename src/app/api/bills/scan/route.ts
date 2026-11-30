import { badRequest, formFiles, readForm, route } from "@/server/http";
import { finishBillScan, prepareBillScan } from "@/server/services/bills";
import { requireUser } from "@/server/session";

/**
 * Gửi 1–6 ảnh (multipart: "images" + "roomId") → AI đọc → hoá đơn nháp.
 * Trả về dạng stream NDJSON (mỗi dòng 1 sự kiện) để app hiện dần từng món:
 *   {"type":"progress","itemCount":5,"items":[…]}   …   {"type":"done","billId":12,…}
 */
export const POST = route(async (req) => {
  const user = await requireUser();
  const form = await readForm(req);
  const roomId = Number(form.get("roomId"));
  if (!Number.isSafeInteger(roomId) || roomId <= 0) throw badRequest("Chọn phòng");
  const prep = await prepareBillScan(user, roomId, formFiles(form, "images"));

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: object) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // Người dùng đã đóng kết nối
        }
      };
      send({ type: "start", imageCount: prep.paths.length });
      try {
        const result = await finishBillScan(user, prep, (p) => send({ type: "progress", ...p }), req.signal);
        if (result) send({ type: "done", ...result });
      } catch (err) {
        console.error("[bills/scan]", err);
        send({ type: "error", message: "Máy chủ gặp lỗi khi tạo hoá đơn, thử lại nhé" });
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      // no-transform: không nén (nén sẽ giữ lại dữ liệu, mất hiệu ứng hiện dần)
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
});
