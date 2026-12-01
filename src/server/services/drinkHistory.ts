import "server-only";
import type { Prisma, User } from "@prisma/client";
import { dateToIsoDate, isoDateToDate } from "@/lib/date";
import { addDays } from "@/lib/history";
import { notFound } from "../http";
import { prisma } from "../prisma";
import type { DrinkHistoryQuery } from "../validators/history";
import { visibleBillsWhere } from "./history";
import { sharesRoomWith } from "./historySummary";

/**
 * Lịch sử uống: mỗi ngày (theo ngày trên hoá đơn) ai uống / ăn món gì, mấy phần, phần tiền bao nhiêu.
 * Lấy từ các hoá đơn đã gửi mà người xem thấy được. "Ai uống món nào" = người được chọn cho món đó lúc chia;
 * món không chọn ai là món chung (chia đều cả nhóm).
 * Mỗi trang lấy trọn 7 ngày tính từ ngày có hoá đơn gần nhất, nên không bao giờ cắt đôi một ngày.
 */
const WINDOW_DAYS = 7;
/** Số món hay uống nhất hiện ở thẻ tổng kết một người */
const TOP_ITEMS = 3;

/** Hoá đơn đã gửi người xem thấy được; chọn một người thì chỉ lấy hoá đơn người đó có phần */
export function drinkBillsWhere(viewer: User, userId?: number): Prisma.BillWhereInput {
  return {
    AND: [
      visibleBillsWhere(viewer),
      { status: { not: "DRAFT" } },
      ...(userId ? [{ shares: { some: { userId, participant: true } } }] : []),
    ],
  };
}

const drinkBillInclude = {
  room: { select: { name: true } },
  payer: { select: { id: true, displayName: true } },
  // Người bị admin bỏ khỏi hoá đơn (participant = false) không tính là có uống
  shares: {
    where: { participant: true },
    orderBy: { id: "asc" },
    select: { userId: true, amount: true, user: { select: { displayName: true } } },
  },
  items: {
    orderBy: { sortOrder: "asc" },
    select: { name: true, kind: true, portions: true, eaters: { where: { portions: { gt: 0 } }, select: { userId: true, portions: true } } },
  },
} satisfies Prisma.BillInclude;

type DrinkBillRow = Prisma.BillGetPayload<{ include: typeof drinkBillInclude }>;
type DrinkItem = { name: string; portions: number };

/** Gộp món trùng tên (vd "Trà đào" và "trà đào") thành một, cộng số phần */
export function mergeItems(items: DrinkItem[]): DrinkItem[] {
  const merged = new Map<string, { portions: number; spellings: Map<string, number> }>();
  for (const item of items) {
    const name = item.name.trim();
    const key = name.toLowerCase();
    const entry = merged.get(key) ?? { portions: 0, spellings: new Map<string, number>() };
    entry.portions += item.portions;
    entry.spellings.set(name, (entry.spellings.get(name) ?? 0) + item.portions);
    merged.set(key, entry);
  }
  return [...merged.values()].map(({ portions, spellings }) => ({ name: bestSpelling(spellings), portions }));
}

const startsUpper = (s: string) => s.charAt(0) !== s.charAt(0).toLowerCase();

/**
 * Tên hiển thị khi gộp: cách viết nhiều phần nhất; bằng nhau thì ưu tiên viết hoa chữ đầu.
 * Không phụ thuộc thứ tự database trả về (trước đây lấy dòng đầu tiên nên lúc "Trà" lúc "trà").
 */
export function bestSpelling(spellings: Map<string, number>): string {
  const ranked = [...spellings.entries()].sort(
    ([a, x], [b, y]) => y - x || Number(startsUpper(b)) - Number(startsUpper(a)) || a.localeCompare(b, "vi"),
  );
  return ranked[0][0];
}

/** Một hoá đơn: từng người uống gì + phần tiền. `onlyUserId` = chỉ giữ dòng của người đó */
function toDrinkBill(b: DrinkBillRow, onlyUserId?: number) {
  const food = b.items.filter((i) => i.kind === "FOOD");
  const rides = b.items.filter((i) => i.kind === "RIDE");
  const people = b.shares
    .filter((s) => !onlyUserId || s.userId === onlyUserId)
    .map((s) => ({
      userId: s.userId,
      displayName: s.user.displayName,
      /** Phần tiền của người này trong hoá đơn (đã gồm tiền xe nếu có đi xe) */
      amount: s.amount,
      items: mergeItems(food.flatMap((i) => i.eaters.filter((e) => e.userId === s.userId).map((e) => ({ name: i.name, portions: e.portions })))),
      /** Có đi chuyến xe nào trong hoá đơn này */
      rode: rides.some((r) => r.eaters.some((e) => e.userId === s.userId)),
    }));
  return {
    id: b.id,
    title: b.title,
    billDate: dateToIsoDate(b.billDate),
    room: b.room.name,
    payer: b.payer,
    people,
    /** Món không chọn người uống → món chung, chia đều cả nhóm */
    sharedItems: mergeItems(food.filter((i) => i.eaters.length === 0).map((i) => ({ name: i.name, portions: i.portions }))),
  };
}

export type DrinkBill = ReturnType<typeof toDrinkBill>;

/** Một trang lịch sử uống, ngày mới → cũ. `nextBefore` = truyền lại vào `before` để lấy 7 ngày cũ hơn */
export async function getDrinkHistory(viewer: User, { userId, before }: DrinkHistoryQuery) {
  const where = drinkBillsWhere(viewer, userId);
  const latest = await prisma.bill.aggregate({
    where: { AND: [where, ...(before ? [{ billDate: { lt: isoDateToDate(before) } }] : [])] },
    _max: { billDate: true },
  });
  const last = latest._max.billDate;
  if (!last) return { days: [], nextBefore: null };

  const from = addDays(dateToIsoDate(last), -(WINDOW_DAYS - 1));
  const [bills, older] = await Promise.all([
    prisma.bill.findMany({
      where: { AND: [where, { billDate: { gte: isoDateToDate(from), lte: last } }] },
      include: drinkBillInclude,
      orderBy: [{ billDate: "desc" }, { id: "desc" }],
    }),
    prisma.bill.findFirst({ where: { AND: [where, { billDate: { lt: isoDateToDate(from) } }] }, select: { id: true } }),
  ]);

  const days: { day: string; bills: DrinkBill[] }[] = [];
  for (const bill of bills.map((b) => toDrinkBill(b, userId))) {
    const group = days.at(-1);
    if (group?.day === bill.billDate) group.bills.push(bill);
    else days.push({ day: bill.billDate, bills: [bill] });
  }
  return { days, nextBefore: older ? from : null };
}

/** Tổng kết uống của một người (trong các hoá đơn đã gửi mà người xem thấy được) */
export async function drinkSummary(viewer: User, userId: number) {
  const person = await prisma.user.findFirst({
    where: { AND: [{ id: userId }, sharesRoomWith(viewer)] },
    select: { id: true, displayName: true, fullName: true },
  });
  if (!person) throw notFound("Không tìm thấy người này");

  const bills = drinkBillsWhere(viewer, userId);
  const [days, spent, eaten] = await Promise.all([
    prisma.bill.groupBy({ by: ["billDate"], where: bills }),
    prisma.billShare.aggregate({ where: { userId, participant: true, bill: bills }, _sum: { amount: true } }),
    prisma.billItemShare.findMany({
      where: { userId, portions: { gt: 0 }, item: { kind: "FOOD", bill: bills } },
      select: { portions: true, item: { select: { name: true } } },
    }),
  ]);
  const items = mergeItems(eaten.map((e) => ({ name: e.item.name, portions: e.portions }))).sort(
    (a, b) => b.portions - a.portions || a.name.localeCompare(b.name, "vi"),
  );

  return {
    person: { ...person, isMe: person.id === viewer.id },
    /** Số ngày có uống (theo ngày trên hoá đơn) */
    dayCount: days.length,
    /** Tổng số phần đã uống / ăn — chỉ món có chọn người, không tính món chung */
    portions: items.reduce((t, i) => t + i.portions, 0),
    /** Tổng phần tiền của người này (gồm cả tiền xe) */
    spent: spent._sum.amount ?? 0,
    /** Món hay uống nhất, nhiều phần nhất trước */
    topItems: items.slice(0, TOP_ITEMS),
  };
}
