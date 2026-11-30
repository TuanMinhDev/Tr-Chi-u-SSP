import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { autoConfirmExpiredClaims } from "@/server/services/autoConfirm";
import { deleteExpiredImages } from "@/server/services/imageCleanup";

/**
 * Việc chạy định kỳ: tự duyệt khoản báo chuyển quá 2 ngày + xoá ảnh quá hạn.
 * - Vercel Cron (gói miễn phí: 1 lần/ngày, xem vercel.json) tự gửi `Authorization: Bearer <CRON_SECRET>`.
 * - Muốn chạy dày hơn: cron-job.org (miễn phí) gọi GET /api/cron kèm đúng header đó, vd 15 phút/lần.
 * Không có cron app vẫn đúng: mở app là tự kiểm tra (autoConfirmIfDue / cleanupImagesIfDue) — cron chỉ là lưới an toàn.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET?.trim()) {
    return NextResponse.json({ error: { code: "CRON_DISABLED", message: "Chưa đặt CRON_SECRET" } }, { status: 503 });
  }
  if (!authorized(req)) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sai mã cron" } }, { status: 401 });

  const started = Date.now();
  const [confirmed, deletedImages] = await Promise.all([autoConfirmExpiredClaims(), deleteExpiredImages()]);
  return NextResponse.json({ data: { confirmed, deletedImages, ms: Date.now() - started } });
}
