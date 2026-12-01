import "server-only";
import type { User } from "@prisma/client";
import { dateToIsoDate } from "@/lib/date";
import { sum } from "@/lib/money";
import { transferNote, vietQrUrl } from "@/lib/vietqr";
import { prisma } from "../prisma";
import { autoConfirmIfDue } from "./autoConfirm";
import { bankOf } from "./users";

const OPEN = ["PENDING", "CLAIMED", "DISPUTED"] as const;

/**
 * Trang chủ: tôi còn nợ ai, ai còn nợ tôi, và các khoản trả thừa cần hoàn.
 * Số tiền là phần CÒN LẠI (đã trừ số đã trả).
 */
export async function paymentSummary(viewer: User) {
  await autoConfirmIfDue();
  const sentBill = { status: { not: "DRAFT" as const } };
  const [owe, owed, refundOut, refundIn] = await Promise.all([
    prisma.billShare.findMany({
      where: { userId: viewer.id, status: { in: [...OPEN] }, bill: { ...sentBill, payerId: { not: viewer.id } } },
      include: { bill: { include: { payer: true } } },
      orderBy: { id: "desc" },
    }),
    prisma.billShare.findMany({
      where: { userId: { not: viewer.id }, status: { in: [...OPEN] }, bill: { ...sentBill, payerId: viewer.id } },
      include: { bill: true, user: { select: { id: true, displayName: true } } },
      orderBy: [{ status: "asc" }, { id: "desc" }],
    }),
    // Tôi là người trả quán, người khác trả thừa → tôi hoàn lại
    prisma.billShare.findMany({
      where: { status: "REFUND", bill: { payerId: viewer.id } },
      include: { bill: true, user: true },
    }),
    // Tôi trả thừa → người trả quán hoàn cho tôi
    prisma.billShare.findMany({
      where: { userId: viewer.id, status: "REFUND" },
      include: { bill: { include: { payer: { select: { displayName: true } } } } },
    }),
  ]);

  const billInfo = (b: { id: number; title: string; billDate: Date }) => ({
    billId: b.id,
    billTitle: b.title,
    billDate: dateToIsoDate(b.billDate),
  });

  const toPay = owe.map((s) => ({
    shareId: s.id,
    ...billInfo(s.bill),
    amount: s.amount - s.paidAmount,
    status: s.status,
    payer: { id: s.bill.payer.id, displayName: s.bill.payer.displayName, hasBank: bankOf(s.bill.payer) !== null },
  }));
  const toReceive = owed.map((s) => ({
    shareId: s.id,
    ...billInfo(s.bill),
    amount: s.amount - s.paidAmount,
    claimAmount: s.claimAmount,
    status: s.status,
    /** Lần gần nhất mình bấm "Nhắc" người này (giới hạn REMIND_COOLDOWN_HOURS giờ một lần) */
    remindedAt: s.remindedAt?.toISOString() ?? null,
    user: s.user,
  }));
  const refundsToSend = refundOut.map((s) => {
    const bank = bankOf(s.user);
    const amount = s.paidAmount - s.amount;
    return {
      shareId: s.id,
      ...billInfo(s.bill),
      amount,
      user: { id: s.user.id, displayName: s.user.displayName },
      qrUrl: bank ? vietQrUrl({ ...bank, amount, note: `HOAN ${transferNote(s.billId, s.user.displayName)}` }) : null,
    };
  });
  const refundsToGet = refundIn.map((s) => ({
    shareId: s.id,
    ...billInfo(s.bill),
    amount: s.paidAmount - s.amount,
    payer: s.bill.payer.displayName,
  }));

  // Trả gộp theo người nhận: một mã QR cho tổng mọi khoản còn trả được (chưa báo chuyển)
  const payTo = [...new Set(owe.map((s) => s.bill.payer.id))].map((payerId) => {
    const mine = owe.filter((s) => s.bill.payer.id === payerId);
    const payer = mine[0].bill.payer;
    const payable = mine.filter((s) => (s.status === "PENDING" || s.status === "DISPUTED") && s.amount - s.paidAmount > 0);
    const total = sum(payable.map((s) => s.amount - s.paidAmount));
    const bank = bankOf(payer);
    const note = transferNote([...new Set(payable.map((s) => s.billId))].sort((a, b) => a - b), viewer.displayName);
    return {
      payer: { id: payer.id, displayName: payer.displayName },
      shareIds: payable.map((s) => s.id),
      total,
      note,
      bank,
      qrUrl: bank && total > 0 ? vietQrUrl({ ...bank, amount: total, note }) : null,
    };
  });

  return {
    totalToPay: sum(toPay.map((s) => s.amount)) + sum(refundsToSend.map((s) => s.amount)),
    totalToReceive: sum(toReceive.map((s) => s.amount)) + sum(refundsToGet.map((s) => s.amount)),
    toPay,
    payTo,
    toReceive,
    refundsToSend,
    refundsToGet,
  };
}
