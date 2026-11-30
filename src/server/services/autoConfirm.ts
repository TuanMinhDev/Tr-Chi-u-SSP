import "server-only";
import { formatVnd } from "@/lib/money";
import { AUTO_CONFIRM_AFTER_MS, canAutoConfirm, outstanding } from "@/lib/shareStatus";
import { prisma } from "../prisma";
import { notify } from "./notifications";
import { describeLeft, settleShare } from "./shareLedger";

/**
 * Khoản đã báo chuyển quá 2 ngày mà người trả quán không bấm gì → tự duyệt "Đã nhận".
 * Admin vẫn sửa lại được nếu sai (Xử lý → nhập số tiền thực nhận).
 */
export async function autoConfirmExpiredClaims(): Promise<number> {
  const deadline = new Date(Date.now() - AUTO_CONFIRM_AFTER_MS);
  const due = (
    await prisma.billShare.findMany({
      where: { status: "CLAIMED", claimedAt: { lte: deadline } },
      include: { bill: { include: { payer: true } }, user: true },
      orderBy: { claimedAt: "asc" },
      take: 500,
    })
  ).filter(canAutoConfirm);

  for (const share of due) {
    const received = share.claimAmount ?? outstanding(share);
    await prisma.$transaction(async (tx) => {
      // Ai đó vừa duyệt / từ chối trong lúc chạy thì bỏ qua
      const still = await tx.billShare.count({ where: { id: share.id, status: "CLAIMED" } });
      if (!still) return;
      const { left } = await settleShare(tx, share, share.paidAmount + received, {
        type: "AUTO_CONFIRM",
        actorId: null,
        amount: received,
        note: "Quá 2 ngày người nhận không duyệt",
      });
      await notify(
        tx,
        [share.userId, share.bill.payerId],
        share.billId,
        `Tự duyệt: ${share.user.displayName} đã chuyển ${formatVnd(received)} cho "${share.bill.title}" — ${describeLeft(left)}`,
      );
    });
  }
  return due.length;
}

let lastRun = 0;

/** Gọi khi mở trang (tối đa 1 lần/phút) — để đúng hạn cả khi server không chạy liên tục */
export async function autoConfirmIfDue() {
  if (Date.now() - lastRun < 60_000) return;
  lastRun = Date.now();
  await autoConfirmExpiredClaims().catch((err) => console.error("[autoConfirm]", err));
}
