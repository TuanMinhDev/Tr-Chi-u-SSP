import "server-only";
import type { Prisma, User } from "@prisma/client";
import { addMonths, monthOf, monthRange } from "@/lib/calendar";
import { dateToIsoDate, isoDateToDate, todayVn } from "@/lib/date";
import { prisma } from "../prisma";
import type { DrinkCalendarQuery } from "../validators/history";
import { drinkBillsWhere, mergeItems } from "./drinkHistory";

/**
 * Lịch uống theo tháng: mỗi ngày (theo ngày trên hoá đơn) uống những món gì — để vẽ ô icon trên lịch.
 * Chọn một người → món người đó uống + món chung của hoá đơn họ có phần; không chọn → mọi món cả nhóm gọi.
 * Mỗi trang 3 tháng tính lùi từ `month`; tháng không có hoá đơn thì bỏ (trừ tháng đầu trang, để luôn thấy tháng này).
 */
const WINDOW_MONTHS = 3;

const calendarInclude = {
  items: {
    where: { kind: "FOOD" },
    orderBy: { sortOrder: "asc" },
    select: { name: true, portions: true, eaters: { where: { portions: { gt: 0 } }, select: { userId: true, portions: true } } },
  },
} satisfies Prisma.BillInclude;

type CalendarBill = Prisma.BillGetPayload<{ include: typeof calendarInclude }>;

/** Món của một hoá đơn: của riêng một người (+ món chung) hoặc của cả nhóm */
function billItems(bill: CalendarBill, userId?: number) {
  return bill.items.flatMap((item) => {
    if (!userId || item.eaters.length === 0) return [{ name: item.name, portions: item.portions }];
    const mine = item.eaters.find((e) => e.userId === userId);
    return mine ? [{ name: item.name, portions: mine.portions }] : [];
  });
}

/** Gom hoá đơn (đã xếp theo ngày) thành từng ngày: món gộp trùng tên, nhiều phần nhất trước */
function toDays(bills: CalendarBill[], userId?: number) {
  const byDay = new Map<string, CalendarBill[]>();
  for (const bill of bills) {
    const day = dateToIsoDate(bill.billDate);
    byDay.set(day, [...(byDay.get(day) ?? []), bill]);
  }
  return [...byDay].map(([day, list]) => ({
    day,
    items: mergeItems(list.flatMap((b) => billItems(b, userId))).sort(
      (a, b) => b.portions - a.portions || a.name.localeCompare(b.name, "vi"),
    ),
    /** Tên quán các hoá đơn hôm đó — để hiện khi ngày đó không ghi món nào */
    titles: list.map((b) => b.title),
  }));
}

export async function getDrinkCalendar(viewer: User, { userId, month = monthOf(todayVn()) }: DrinkCalendarQuery) {
  const where = drinkBillsWhere(viewer, userId);
  const firstMonth = addMonths(month, -(WINDOW_MONTHS - 1));
  const from = isoDateToDate(monthRange(firstMonth)[0]);
  const to = isoDateToDate(monthRange(month)[1]);

  const [bills, older] = await Promise.all([
    prisma.bill.findMany({
      where: { AND: [where, { billDate: { gte: from, lte: to } }] },
      include: calendarInclude,
      orderBy: [{ billDate: "asc" }, { id: "asc" }],
    }),
    prisma.bill.aggregate({ where: { AND: [where, { billDate: { lt: from } }] }, _max: { billDate: true } }),
  ]);

  const days = toDays(bills, userId);
  const months = Array.from({ length: WINDOW_MONTHS }, (_, i) => addMonths(month, -i))
    .map((m) => ({ month: m, days: days.filter((d) => monthOf(d.day) === m) }))
    .filter((m, i) => i === 0 || m.days.length > 0);

  const last = older._max.billDate;
  return { months, nextMonth: last ? monthOf(dateToIsoDate(last)) : null };
}
