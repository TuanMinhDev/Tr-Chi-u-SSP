import "server-only";
import type { Prisma, ShareEventType } from "@prisma/client";
import { prisma } from "../../prisma";

/** Số người mỗi bảng xếp hạng */
const TOP = 5;
/** Sự kiện tính là "đã trả": báo chuyển khoản / tiền mặt, hoặc người trả quán ghi nhận tiền mặt */
const PAY_EVENTS: ShareEventType[] = ["CLAIM", "CLAIM_NO_PROOF", "CLAIM_CASH", "RECEIVE_CASH"];

/** Tên hiển thị của những người có trên bảng */
async function namesOf(ids: number[]) {
  const users = await prisma.user.findMany({ where: { id: { in: [...new Set(ids)] } }, select: { id: true, displayName: true } });
  return new Map(users.map((u) => [u.id, u.displayName]));
}

/** Uống nhiều nhất: số phần được chọn, bằng nhau thì ai tiêu nhiều hơn đứng trước */
async function drinkers(bills: Prisma.BillWhereInput) {
  const [eaten, spent] = await Promise.all([
    prisma.billItemShare.groupBy({ by: ["userId"], where: { portions: { gt: 0 }, item: { kind: "FOOD", bill: bills } }, _sum: { portions: true } }),
    prisma.billShare.groupBy({ by: ["userId"], where: { participant: true, amount: { gt: 0 }, bill: bills }, _sum: { amount: true } }),
  ]);
  const portions = new Map(eaten.map((e) => [e.userId, e._sum.portions ?? 0]));
  return spent
    .map((s) => ({ userId: s.userId, portions: portions.get(s.userId) ?? 0, spent: s._sum.amount ?? 0 }))
    .sort((a, b) => b.portions - a.portions || b.spent - a.spent)
    .slice(0, TOP);
}

/** Trả quán (bao) nhiều nhất: tổng tiền các hoá đơn người đó trả quán trước */
async function treaters(bills: Prisma.BillWhereInput) {
  const rows = await prisma.bill.groupBy({ by: ["payerId"], where: bills, _sum: { total: true }, _count: { _all: true } });
  return rows
    .map((r) => ({ userId: r.payerId, bills: r._count._all, total: r._sum.total ?? 0 }))
    .sort((a, b) => b.total - a.total || b.bills - a.bills)
    .slice(0, TOP);
}

/** Trả nợ nhanh nhất: trung bình từ lúc hoá đơn được gửi đến lần báo trả / nhận tiền đầu tiên */
async function fastPayers(bills: Prisma.BillWhereInput) {
  const shares = await prisma.billShare.findMany({
    where: { participant: true, amount: { gt: 0 }, bill: bills, events: { some: { type: { in: PAY_EVENTS } } } },
    select: {
      userId: true,
      bill: { select: { sentAt: true, payerId: true } },
      events: { where: { type: { in: PAY_EVENTS } }, orderBy: { createdAt: "asc" }, take: 1, select: { createdAt: true } },
    },
  });
  const waits = new Map<number, number[]>();
  for (const share of shares) {
    const paidAt = share.events[0]?.createdAt;
    if (!paidAt || !share.bill.sentAt || share.userId === share.bill.payerId) continue;
    const ms = Math.max(0, paidAt.getTime() - share.bill.sentAt.getTime());
    waits.set(share.userId, [...(waits.get(share.userId) ?? []), ms]);
  }
  return [...waits]
    .map(([userId, list]) => ({ userId, count: list.length, avgMs: Math.round(list.reduce((t, v) => t + v, 0) / list.length) }))
    .sort((a, b) => a.avgMs - b.avgMs || b.count - a.count)
    .slice(0, TOP);
}

/** Ba bảng xếp hạng của cả nhóm trong kỳ (không phụ thuộc người đang chọn) */
export async function leaderboards(bills: Prisma.BillWhereInput) {
  const [drink, treat, fast] = await Promise.all([drinkers(bills), treaters(bills), fastPayers(bills)]);
  const names = await namesOf([...drink, ...treat, ...fast].map((r) => r.userId));
  const named = <T extends { userId: number }>(rows: T[]) => rows.map((r) => ({ ...r, displayName: names.get(r.userId) ?? "?" }));
  return { drinkers: named(drink), treaters: named(treat), fastPayers: named(fast) };
}
