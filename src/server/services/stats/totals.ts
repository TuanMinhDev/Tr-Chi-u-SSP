import "server-only";
import type { Prisma } from "@prisma/client";
import { monthOf, monthRange } from "@/lib/calendar";
import { dateToIsoDate } from "@/lib/date";
import { prisma } from "../../prisma";
import { withPerson } from "./scope";

/**
 * Số tổng của một kỳ. Một người: phần tiền của họ, số ngày / hoá đơn họ có phần, số phần họ được chọn.
 * Cả nhóm: tổng các hoá đơn, mọi phần món đã gọi.
 */
export async function periodTotals(bills: Prisma.BillWhereInput, userId?: number) {
  const scoped = withPerson(bills, userId);
  const [days, billCount, spent, portions] = await Promise.all([
    prisma.bill.groupBy({ by: ["billDate"], where: scoped }),
    prisma.bill.count({ where: scoped }),
    periodSpent(bills, userId),
    userId
      ? prisma.billItemShare
          .aggregate({ where: { userId, portions: { gt: 0 }, item: { kind: "FOOD", bill: bills } }, _sum: { portions: true } })
          .then((r) => r._sum.portions ?? 0)
      : prisma.billItem.aggregate({ where: { kind: "FOOD", bill: bills }, _sum: { portions: true } }).then((r) => r._sum.portions ?? 0),
  ]);
  return {
    /** Tổng tiền (gồm tiền xe) */
    spent,
    /** Số ngày có uống */
    days: days.length,
    bills: billCount,
    /** Số ly / phần — một người thì chỉ tính món có chọn họ (không tính món chung) */
    portions,
    /** Trung bình mỗi ngày có uống */
    perDay: days.length > 0 ? Math.round(spent / days.length) : 0,
  };
}

/** Tổng tiền của kỳ: phần của một người, hoặc tổng các hoá đơn */
export async function periodSpent(bills: Prisma.BillWhereInput, userId?: number): Promise<number> {
  if (userId) {
    const r = await prisma.billShare.aggregate({ where: { userId, participant: true, bill: bills }, _sum: { amount: true } });
    return r._sum.amount ?? 0;
  }
  const r = await prisma.bill.aggregate({ where: bills, _sum: { total: true } });
  return r._sum.total ?? 0;
}

/** Tiền theo từng tháng (cho biểu đồ cột). `bills` phải đã lọc trong khoảng các tháng này */
export async function monthlySpent(bills: Prisma.BillWhereInput, months: string[], userId?: number) {
  const rows = userId
    ? (
        await prisma.billShare.findMany({
          where: { userId, participant: true, bill: bills },
          select: { amount: true, bill: { select: { billDate: true } } },
        })
      ).map((s) => ({ date: s.bill.billDate, amount: s.amount }))
    : (await prisma.bill.findMany({ where: bills, select: { billDate: true, total: true } })).map((b) => ({ date: b.billDate, amount: b.total }));

  const byMonth = new Map<string, number>();
  for (const row of rows) {
    const month = monthOf(dateToIsoDate(row.date));
    byMonth.set(month, (byMonth.get(month) ?? 0) + row.amount);
  }
  return months.map((month) => ({ month, spent: byMonth.get(month) ?? 0 }));
}

/** Khoảng ngày bao trọn các tháng trên biểu đồ */
export const monthsSpan = (months: string[]): [string, string] => [monthRange(months[0])[0], monthRange(months.at(-1)!)[1]];
