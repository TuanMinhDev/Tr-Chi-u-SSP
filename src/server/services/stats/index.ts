import "server-only";
import type { User } from "@prisma/client";
import { periodRange, shiftPeriod, trendMonths } from "@/lib/stats";
import { notFound } from "../../http";
import { prisma } from "../../prisma";
import type { StatsQuery } from "../../validators/stats";
import { sharesRoomWith } from "../historySummary";
import { leaderboards } from "./boards";
import { billsBetween } from "./scope";
import { topItems, topShops } from "./tops";
import { monthlySpent, monthsSpan, periodSpent, periodTotals } from "./totals";

/**
 * Thống kê một kỳ (tháng / năm, theo ngày trên hoá đơn) trên các hoá đơn đã gửi mà người xem thấy được.
 * Chọn một người → số tổng, biểu đồ, món & quán là của người đó; bảng xếp hạng luôn là cả nhóm.
 */
export async function getStats(viewer: User, { userId, period }: StatsQuery) {
  const person = userId
    ? await prisma.user.findFirst({ where: { AND: [{ id: userId }, sharesRoomWith(viewer)] }, select: { id: true, displayName: true } })
    : null;
  if (userId && !person) throw notFound("Không tìm thấy người này");

  const bills = billsBetween(viewer, ...periodRange(period));
  const months = trendMonths(period);
  const [totals, previousSpent, trend, items, shops, boards] = await Promise.all([
    periodTotals(bills, userId),
    periodSpent(billsBetween(viewer, ...periodRange(shiftPeriod(period, -1))), userId),
    monthlySpent(billsBetween(viewer, ...monthsSpan(months)), months, userId),
    topItems(bills, userId),
    topShops(bills, userId),
    leaderboards(bills),
  ]);

  return {
    period,
    person: person && { ...person, isMe: person.id === viewer.id },
    totals,
    /** Tổng tiền kỳ liền trước — để so sánh tăng / giảm */
    previousSpent,
    trend,
    topItems: items,
    topShops: shops,
    boards,
  };
}
