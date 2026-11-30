import "server-only";
import type { Prisma, User } from "@prisma/client";
import { notFound } from "../http";
import { prisma } from "../prisma";
import { visibleBillsWhere } from "./history";

const OPEN = ["PENDING", "CLAIMED", "DISPUTED"] as const;
const personSelect = { id: true, displayName: true, fullName: true } as const;

/** Có chung phòng với người xem (admin xem được mọi người) */
export function sharesRoomWith(viewer: User): Prisma.UserWhereInput {
  if (viewer.role === "ADMIN") return {};
  return { OR: [{ id: viewer.id }, { rooms: { some: { room: { members: { some: { userId: viewer.id } } } } } }] };
}

/** Những người chọn được để xem lịch sử: tôi trước, rồi người cùng phòng theo tên */
export async function historyPeople(viewer: User) {
  const users = await prisma.user.findMany({
    where: { AND: [{ active: true }, sharesRoomWith(viewer)] },
    select: personSelect,
    orderBy: { displayName: "asc" },
  });
  const me = users.filter((u) => u.id === viewer.id);
  return [...me, ...users.filter((u) => u.id !== viewer.id)].map((u) => ({ ...u, isMe: u.id === viewer.id }));
}

/**
 * Tổng kết một người (trong các hoá đơn đã gửi mà người xem thấy được):
 * số hoá đơn đã chụp, đã trả quán bao nhiêu, đã trả người khác, đã nhận lại, còn nợ.
 */
export async function personSummary(viewer: User, userId: number) {
  const person = await prisma.user.findFirst({ where: { AND: [{ id: userId }, sharesRoomWith(viewer)] }, select: personSelect });
  if (!person) throw notFound("Không tìm thấy người này");

  const bills: Prisma.BillWhereInput = { AND: [visibleBillsWhere(viewer), { status: { not: "DRAFT" } }] };
  const asPayer: Prisma.BillWhereInput = { AND: [bills, { payerId: userId }] };
  const asDebtor: Prisma.BillWhereInput = { AND: [bills, { payerId: { not: userId } }] };

  const [scannedCount, paidBills, paidOut, received, open] = await Promise.all([
    prisma.bill.count({ where: { AND: [bills, { createdById: userId }] } }),
    prisma.bill.aggregate({ where: asPayer, _sum: { total: true }, _count: true }),
    prisma.billShare.aggregate({ where: { userId, bill: asDebtor }, _sum: { paidAmount: true } }),
    prisma.billShare.aggregate({ where: { userId: { not: userId }, bill: asPayer }, _sum: { paidAmount: true } }),
    prisma.billShare.aggregate({
      where: { userId, status: { in: [...OPEN] }, bill: asDebtor },
      _sum: { amount: true, paidAmount: true },
      _count: true,
    }),
  ]);

  return {
    person: { ...person, isMe: person.id === viewer.id },
    /** Số hoá đơn người này chụp / tạo (đã gửi) */
    scannedCount,
    /** Số hoá đơn + tổng tiền người này trả quán trước */
    paidBillCount: paidBills._count,
    paidBillTotal: paidBills._sum.total ?? 0,
    /** Đã trả cho người trả quán (đã được duyệt) */
    paidOut: paidOut._sum.paidAmount ?? 0,
    /** Người khác đã trả lại cho người này (đã duyệt) */
    received: received._sum.paidAmount ?? 0,
    /** Còn nợ + số khoản chưa xong */
    owing: (open._sum.amount ?? 0) - (open._sum.paidAmount ?? 0),
    owingCount: open._count,
  };
}
