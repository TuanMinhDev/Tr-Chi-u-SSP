import "server-only";
import type { Prisma, ShareEventType } from "@prisma/client";
import { formatVnd } from "@/lib/money";
import { settleStatus } from "@/lib/shareStatus";

type Tx = Prisma.TransactionClient;

/** Khoản đủ thông tin để tính lại */
export interface LedgerShare {
  id: number;
  billId: number;
  amount: number;
  paidAmount: number;
}

interface EventInput {
  type: ShareEventType;
  actorId: number | null;
  amount?: number | null;
  note?: string | null;
  imagePath?: string | null;
  /** Trả gộp nhiều hoá đơn trong 1 lần: chung một mã cho mọi event của lần đó */
  batchId?: string | null;
}

export async function logEvent(tx: Tx, shareId: number, event: EventInput) {
  await tx.shareEvent.create({
    data: {
      shareId,
      actorId: event.actorId,
      type: event.type,
      amount: event.amount ?? null,
      note: event.note?.slice(0, 500) ?? null,
      imagePath: event.imagePath ?? null,
      batchId: event.batchId ?? null,
    },
  });
}

/**
 * Đặt lại "đã trả" của một khoản rồi tính trạng thái: còn nợ / xong / cần hoàn lại.
 * Dùng khi người trả quán duyệt, hệ thống tự duyệt, admin nhập số tiền thực nhận.
 */
export async function settleShare(tx: Tx, share: LedgerShare, paidAmount: number, event: EventInput) {
  const status = settleStatus(share.amount, paidAmount);
  await tx.billShare.update({
    where: { id: share.id },
    data: {
      paidAmount,
      status,
      claimAmount: null,
      confirmedAt: status === "CONFIRMED" ? new Date() : null,
    },
  });
  await logEvent(tx, share.id, event);
  await refreshBillStatus(tx, share.billId);
  return { status, left: share.amount - paidAmount };
}

/** Hoá đơn "Đã xong" khi mọi khoản xong, ngược lại "Đang thu" (vd admin sửa làm phát sinh nợ mới) */
export async function refreshBillStatus(tx: Tx, billId: number) {
  const bill = await tx.bill.findUnique({ where: { id: billId }, select: { status: true } });
  if (!bill || bill.status === "DRAFT") return;
  const open = await tx.billShare.count({ where: { billId, status: { not: "CONFIRMED" } } });
  const status = open === 0 ? "DONE" : "SENT";
  if (status !== bill.status) await tx.bill.update({ where: { id: billId }, data: { status } });
}

/** Câu mô tả kết quả sau khi tính lại, dùng trong thông báo */
export function describeLeft(left: number): string {
  if (left > 0) return `còn thiếu ${formatVnd(left)}`;
  if (left < 0) return `thừa ${formatVnd(-left)}, sẽ được hoàn lại`;
  return "đã đủ";
}
