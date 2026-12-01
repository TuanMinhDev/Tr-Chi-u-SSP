import "server-only";
import type { User } from "@prisma/client";
import { REMIND_COOLDOWN_HOURS } from "@/lib/constants";
import { formatDateTime } from "@/lib/date";
import { formatVnd, sum } from "@/lib/money";
import { badRequest, conflict } from "../http";
import { prisma } from "../prisma";
import { notify } from "./notifications";

const COOLDOWN_MS = REMIND_COOLDOWN_HOURS * 3_600_000;

/**
 * Nút "Nhắc" ở Trang chủ: người trả quán nhắc một người còn nợ mình → người đó nhận thông báo tổng tiền + tên hoá đơn.
 * Chỉ nhắc khoản chưa báo chuyển (đang nợ / mâu thuẫn); mỗi người tối đa 1 lần trong REMIND_COOLDOWN_HOURS giờ.
 */
export async function remindDebtor(viewer: User, userId: number) {
  if (userId === viewer.id) throw badRequest("Không tự nhắc mình được");
  const shares = await prisma.billShare.findMany({
    where: { userId, status: { in: ["PENDING", "DISPUTED"] }, bill: { status: { not: "DRAFT" }, payerId: viewer.id } },
    select: { id: true, amount: true, paidAmount: true, remindedAt: true, bill: { select: { id: true, title: true } } },
    orderBy: { id: "desc" },
  });
  const open = shares.filter((s) => s.amount - s.paidAmount > 0);
  if (open.length === 0) throw badRequest("Người này không còn khoản nào cần nhắc", "NOTHING_TO_REMIND");

  const last = Math.max(0, ...open.map((s) => s.remindedAt?.getTime() ?? 0));
  if (Date.now() - last < COOLDOWN_MS) {
    throw conflict(`Bạn đã nhắc lúc ${formatDateTime(new Date(last).toISOString())} — nhắc lại được sau ${formatDateTime(new Date(last + COOLDOWN_MS).toISOString())}`, "REMIND_TOO_SOON");
  }

  const total = sum(open.map((s) => s.amount - s.paidAmount));
  const titles = [...new Set(open.map((s) => s.bill.title))];
  const list = titles.length <= 2 ? titles.join(", ") : `${titles.slice(0, 2).join(", ")} và ${titles.length - 2} hoá đơn khác`;
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.billShare.updateMany({ where: { id: { in: open.map((s) => s.id) } }, data: { remindedAt: now } });
    await notify(tx, [userId], open.length === 1 ? open[0].bill.id : null, `${viewer.displayName} nhắc bạn trả ${formatVnd(total)} (${list}) — vào Trang chủ bấm Thanh toán là xong`);
  });
  return { remindedAt: now.toISOString(), total };
}
