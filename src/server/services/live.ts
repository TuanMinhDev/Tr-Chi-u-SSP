import "server-only";
import type { User } from "@prisma/client";
import { LIVE_NOTICES } from "@/lib/live";
import { prisma } from "../prisma";

type PulseRow = { bills: number; billAt: Date | null; eventId: number | null; unread: number };

/**
 * "Có gì mới không?" — mỗi máy hỏi vài giây một lần nên chỉ đếm / lấy số lớn nhất, không tải dữ liệu nặng.
 * `stamp` đổi khi trong các hoá đơn tôi xem được (cùng phòng, tôi trả quán hoặc có phần) có người
 * báo đã trả / được duyệt / bị từ chối / hoàn tiền / admin xử lý (mỗi việc thêm một ShareEvent),
 * hoá đơn được gửi / sửa / xong / xoá, hoặc tôi có thông báo mới.
 */
export async function livePulse(viewer: User) {
  const isAdmin = viewer.role === "ADMIN";
  const [rows, latest] = await Promise.all([
    prisma.$queryRaw<PulseRow[]>`
      WITH vis AS (
        SELECT b.id, b."updatedAt" FROM "Bill" b
        WHERE b.status <> 'DRAFT' AND (
          ${isAdmin}::boolean
          OR b."payerId" = ${viewer.id}
          OR EXISTS (SELECT 1 FROM "RoomMember" m WHERE m."roomId" = b."roomId" AND m."userId" = ${viewer.id})
          OR EXISTS (SELECT 1 FROM "BillShare" s WHERE s."billId" = b.id AND s."userId" = ${viewer.id})
        )
      )
      SELECT
        (SELECT count(*)::int FROM vis) AS bills,
        (SELECT max(vis."updatedAt") FROM vis) AS "billAt",
        (SELECT max(e.id) FROM "ShareEvent" e JOIN "BillShare" s ON s.id = e."shareId" JOIN vis ON vis.id = s."billId") AS "eventId",
        (SELECT count(*)::int FROM "Notification" n WHERE n."userId" = ${viewer.id} AND n."readAt" IS NULL) AS unread`,
    prisma.notification.findMany({
      where: { userId: viewer.id },
      orderBy: { id: "desc" },
      take: LIVE_NOTICES,
      select: { id: true, billId: true, message: true },
    }),
  ]);
  const row = rows[0];
  const stamp = [row.bills, row.billAt?.getTime() ?? 0, row.eventId ?? 0, row.unread, latest[0]?.id ?? 0].join(".");
  return { stamp, unread: row.unread, latest };
}
