import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../prisma";
import { bestSpelling, mergeItems } from "../drinkHistory";
import { withPerson } from "./scope";

/** Số dòng mỗi danh sách "hay gọi nhất" */
const TOP = 5;

/** Món uống / ăn nhiều phần nhất (gộp trùng tên). Một người: chỉ món có chọn họ */
export async function topItems(bills: Prisma.BillWhereInput, userId?: number) {
  const rows = userId
    ? (
        await prisma.billItemShare.findMany({
          where: { userId, portions: { gt: 0 }, item: { kind: "FOOD", bill: bills } },
          select: { portions: true, item: { select: { name: true } } },
        })
      ).map((r) => ({ name: r.item.name, portions: r.portions }))
    : await prisma.billItem.findMany({ where: { kind: "FOOD", bill: bills }, select: { name: true, portions: true } });

  return mergeItems(rows)
    .sort((a, b) => b.portions - a.portions || a.name.localeCompare(b.name, "vi"))
    .slice(0, TOP);
}

/** Quán đặt nhiều lần nhất (tên hoá đơn, gộp hoa/thường) + tiền đã tiêu ở quán đó */
export async function topShops(bills: Prisma.BillWhereInput, userId?: number) {
  const rows = await prisma.bill.findMany({
    where: withPerson(bills, userId),
    select: { title: true, total: true, shares: { where: { userId: userId ?? 0 }, select: { amount: true } } },
  });

  // Tên hiển thị = cách viết hay dùng nhất (không lấy dòng đầu: database không hứa thứ tự → lúc "Phúc Long" lúc "phúc long")
  const shops = new Map<string, { spellings: Map<string, number>; bills: number; spent: number }>();
  for (const row of rows) {
    const name = row.title.trim();
    const key = name.toLowerCase();
    const shop = shops.get(key) ?? { spellings: new Map<string, number>(), bills: 0, spent: 0 };
    shop.spellings.set(name, (shop.spellings.get(name) ?? 0) + 1);
    shop.bills += 1;
    shop.spent += userId ? (row.shares[0]?.amount ?? 0) : row.total;
    shops.set(key, shop);
  }
  return [...shops.values()]
    .map(({ spellings, bills, spent }) => ({ name: bestSpelling(spellings), bills, spent }))
    .sort((a, b) => b.bills - a.bills || b.spent - a.spent)
    .slice(0, TOP);
}
