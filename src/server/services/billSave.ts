import "server-only";
import type { Prisma, User } from "@prisma/client";
import { splitBill, SplitError, type SplitResult } from "@/lib/billSplit";
import { ROUND_TO } from "@/lib/constants";
import { isoDateToDate } from "@/lib/date";
import { formatVnd } from "@/lib/money";
import { badRequest, conflict, notFound } from "../http";
import { prisma } from "../prisma";
import type { BillPayload } from "../validators/bills";
import { getBillDetail } from "./bills";
import { notify } from "./notifications";
import { assertRideImages, cleanupRideImages } from "./rides";
import { bankOf } from "./users";

export const TX_OPTIONS = { timeout: 15_000 };

/** Lưu nháp: ghi toàn bộ nội dung, chưa gửi cho ai */
export async function saveDraft(viewer: User, id: number, payload: BillPayload) {
  const bill = await assertEditable(viewer, id);
  await loadPeople(bill.roomId, payload, id);
  let result: SplitResult | null = null;
  try {
    result = split(payload);
  } catch (err) {
    if (!(err instanceof SplitError)) throw err;
  }
  await prisma.$transaction(async (tx) => {
    await writeContent(tx, id, payload, result?.grandTotal ?? 0);
    await writeDraftShares(tx, id, payload, result);
  }, TX_OPTIONS);
  await cleanupRideImages(id);
  return getBillDetail(viewer, id);
}

/**
 * Chốt & gửi: server tự tính lại phần mỗi người, khoá hoá đơn, gửi thông báo.
 * Phần của người trả quán (và phần 0đ) coi như đã xong.
 */
export async function sendBill(viewer: User, id: number, payload: BillPayload) {
  const bill = await assertEditable(viewer, id);
  const people = await loadPeople(bill.roomId, payload, id);
  const result = splitOrThrow(payload);
  const payer = people.get(payload.payerId)!;
  const debtors = result.shares.filter((s) => s.userId !== payer.id && s.amount > 0);
  if (debtors.length > 0 && !bankOf(payer)) {
    throw badRequest(`${payer.displayName} chưa khai báo tài khoản ngân hàng nhận tiền (mục "Tôi")`, "PAYER_NO_BANK");
  }

  await prisma.$transaction(async (tx) => {
    // Chặn bấm gửi 2 lần cùng lúc
    const locked = await tx.bill.updateMany({
      where: { id, status: "DRAFT" },
      data: { status: debtors.length > 0 ? "SENT" : "DONE", sentAt: new Date() },
    });
    if (locked.count === 0) throw conflict("Hoá đơn đã được gửi rồi");

    await writeContent(tx, id, payload, result.grandTotal);
    await tx.billShare.deleteMany({ where: { billId: id } });
    await tx.billShare.createMany({
      data: result.shares.map((s) => {
        const done = s.userId === payer.id || s.amount === 0;
        return {
          billId: id,
          userId: s.userId,
          amount: s.amount,
          parts: partsOf(payload, s.userId),
          paidAmount: done ? s.amount : 0,
          status: done ? ("CONFIRMED" as const) : ("PENDING" as const),
          confirmedAt: done ? new Date() : null,
        };
      }),
    });
    for (const debtor of debtors) {
      await notify(tx, [debtor.userId], id, `${payer.displayName} đã chốt "${payload.title}": bạn cần chuyển ${formatVnd(debtor.amount)}`);
    }
  }, TX_OPTIONS);
  await cleanupRideImages(id);
  return getBillDetail(viewer, id);
}

async function assertEditable(viewer: User, id: number) {
  const bill = await prisma.bill.findUnique({ where: { id }, select: { status: true, createdById: true, roomId: true } });
  if (!bill || (bill.createdById !== viewer.id && viewer.role !== "ADMIN")) throw notFound("Không tìm thấy hoá đơn");
  if (bill.status !== "DRAFT") throw conflict("Hoá đơn đã chốt & gửi — chỉ admin sửa được (nút Sửa trong hoá đơn)");
  return bill;
}

/**
 * Người trả + người tham gia phải là thành viên đang hoạt động của phòng — trừ người ĐÃ CÓ trong hoá đơn
 * (đã rời phòng / bị khoá sau đó vẫn giữ được, để sửa hoá đơn không xoá mất nợ của họ) và người trả quán
 * của hoá đơn đã gửi (không đổi được). Người lấy món / đi xe phải nằm trong danh sách tham gia.
 */
export async function loadPeople(roomId: number, payload: BillPayload, billId?: number) {
  const ids = [...new Set([...payload.participantIds, payload.payerId])];
  const [users, bill] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: ids } }, include: { rooms: { where: { roomId }, select: { roomId: true } } } }),
    billId === undefined
      ? null
      : prisma.bill.findUnique({ where: { id: billId }, select: { status: true, payerId: true, shares: { where: { participant: true }, select: { userId: true } } } }),
  ]);
  const already = new Set(bill?.shares.map((s) => s.userId));
  if (bill && bill.status !== "DRAFT") already.add(bill.payerId);
  for (const id of ids) {
    const user = users.find((u) => u.id === id);
    if (!user) throw badRequest("Có người không tồn tại trong app");
    if (already.has(id) || (user.active && user.rooms.length > 0)) continue;
    const why = !user.active ? "đã bị khoá" : user.role === "ADMIN" ? "là admin, không ở phòng này" : "không ở phòng này";
    throw badRequest(`${user.displayName} ${why} — ${id === payload.payerId ? "chọn lại người đã trả tiền cho quán" : "bỏ người này ra"}`);
  }

  const participants = new Set(payload.participantIds);
  for (const item of payload.items) {
    if (item.eaters.some((e) => !participants.has(e.userId))) {
      throw badRequest(`Món "${item.name}" có người không nằm trong danh sách tham gia`);
    }
  }
  for (const ride of payload.rides) {
    if (ride.riderIds.some((id) => !participants.has(id))) {
      throw badRequest(`Chuyến "${ride.name}" có người không nằm trong danh sách tham gia`);
    }
  }
  if (billId !== undefined) await assertRideImages(billId, payload.rides.map((r) => r.imageId));
  return new Map(users.map((u) => [u.id, u]));
}

/** Chia đều: người này trả mấy phần (mặc định 1) */
export function partsOf(payload: BillPayload, userId: number): number {
  return payload.participantParts.find((p) => p.userId === userId)?.parts ?? 1;
}

function split(payload: BillPayload): SplitResult {
  return splitBill({
    mode: payload.splitMode,
    participantIds: payload.participantIds,
    payerId: payload.payerId,
    parts: payload.participantParts,
    items: [
      ...payload.items,
      // Tiền xe: chia đều cho người đi chuyến đó (không ai được chọn thì cả nhóm)
      ...payload.rides.map((r) => ({ amount: r.amount, eaters: r.riderIds.map((userId) => ({ userId, portions: 1 })), ride: true })),
    ],
    extras: payload.extras,
    roundTo: ROUND_TO,
  });
}

/** Chia tiền, lỗi thì trả 400 dễ hiểu (dùng khi gửi / admin sửa) */
export function splitOrThrow(payload: BillPayload): SplitResult {
  if (payload.items.length === 0 && payload.rides.length === 0) throw badRequest("Hoá đơn chưa có món nào");
  let result: SplitResult;
  try {
    result = split(payload);
  } catch (err) {
    if (err instanceof SplitError) throw badRequest(err.message);
    throw err;
  }
  if (result.grandTotal <= 0) throw badRequest("Tổng tiền phải lớn hơn 0");
  return result;
}

/** Ghi đè thông tin chung, món (kèm ai lấy mấy phần), tiền xe (kèm ai đi), phụ phí của hoá đơn */
export async function writeContent(tx: Prisma.TransactionClient, billId: number, p: BillPayload, total: number) {
  await tx.bill.update({
    where: { id: billId },
    data: {
      title: p.title,
      billDate: isoDateToDate(p.billDate),
      payerId: p.payerId,
      splitMode: p.splitMode,
      printedTotal: p.printedTotal,
      total,
    },
  });

  await tx.billItem.deleteMany({ where: { billId } });
  for (const [i, item] of p.items.entries()) {
    const eaters = new Map<number, number>();
    for (const e of item.eaters) eaters.set(e.userId, (eaters.get(e.userId) ?? 0) + e.portions);
    await tx.billItem.create({
      data: {
        billId,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        amount: item.amount,
        listPrice: item.listPrice,
        salePrice: item.salePrice,
        portions: item.portions,
        personName: item.personName,
        sortOrder: i,
        eaters: { create: [...eaters].map(([userId, portions]) => ({ userId, portions })) },
      },
    });
  }

  for (const [i, ride] of p.rides.entries()) {
    await tx.billItem.create({
      data: {
        billId,
        kind: "RIDE",
        name: ride.name,
        quantity: 1,
        unitPrice: ride.amount,
        amount: ride.amount,
        imageId: ride.imageId,
        sortOrder: 1000 + i,
        eaters: { create: [...new Set(ride.riderIds)].map((userId) => ({ userId, portions: 1 })) },
      },
    });
  }

  await tx.billExtra.deleteMany({ where: { billId } });
  await tx.billExtra.createMany({ data: p.extras.map((e, i) => ({ billId, name: e.name, amount: e.amount, sortOrder: i })) });
}

/** Nháp: danh sách người tham gia + số tiền xem trước (chưa ai nợ ai) */
async function writeDraftShares(tx: Prisma.TransactionClient, billId: number, p: BillPayload, result: SplitResult | null) {
  const amounts = new Map(result?.shares.map((s) => [s.userId, s.amount]));
  await tx.billShare.deleteMany({ where: { billId } });
  await tx.billShare.createMany({
    data: [...new Set(p.participantIds)].map((userId) => ({ billId, userId, amount: amounts.get(userId) ?? 0, parts: partsOf(p, userId) })),
  });
}
