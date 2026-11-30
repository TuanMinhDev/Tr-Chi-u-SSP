import "server-only";
import type { Prisma, User } from "@prisma/client";
import { isoDateToDate } from "@/lib/date";
import { visibleBillsWhere } from "../history";

/** Hoá đơn đã gửi mà người xem thấy được, ngày trên hoá đơn trong [from, to] (cả hai đầu) */
export function billsBetween(viewer: User, from: string, to: string): Prisma.BillWhereInput {
  return {
    AND: [
      visibleBillsWhere(viewer),
      { status: { not: "DRAFT" } },
      { billDate: { gte: isoDateToDate(from), lte: isoDateToDate(to) } },
    ],
  };
}

/** Chỉ hoá đơn có phần của một người (không truyền = giữ nguyên) */
export function withPerson(bills: Prisma.BillWhereInput, userId?: number): Prisma.BillWhereInput {
  return userId ? { AND: [bills, { shares: { some: { userId, participant: true } } }] } : bills;
}
