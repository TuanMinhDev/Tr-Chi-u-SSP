import "server-only";
import type { Prisma, ShareStatus, User } from "@prisma/client";
import { formatVnd } from "@/lib/money";
import { settleStatus } from "@/lib/shareStatus";
import { badRequest, notFound } from "../http";
import { prisma } from "../prisma";
import type { BillPayload } from "../validators/bills";
import { loadPeople, partsOf, splitOrThrow, TX_OPTIONS, writeContent } from "./billSave";
import { getBillDetail } from "./bills";
import { cleanupRideImages } from "./rides";
import { notify } from "./notifications";
import { logEvent, refreshBillStatus } from "./shareLedger";

type Tx = Prisma.TransactionClient;
type ExistingShare = {
  id: number;
  userId: number;
  amount: number;
  paidAmount: number;
  claimAmount: number | null;
  status: ShareStatus;
  participant: boolean;
  parts: number;
};

/**
 * Admin sửa hoá đơn ĐÃ GỬI (chọn sai người, sai số phần, sai giá…).
 * Tính lại phần mỗi người, giữ nguyên số đã trả → còn nợ / xong / cần hoàn tính lại.
 * Ai bị đổi số tiền đều được báo, kèm lý do.
 */
export async function reviseBill(admin: User, id: number, payload: BillPayload, reason: string) {
  const bill = await prisma.bill.findUnique({ where: { id }, include: { shares: true } });
  if (!bill) throw notFound("Không tìm thấy hoá đơn");
  if (bill.status === "DRAFT") throw badRequest("Hoá đơn nháp thì sửa và lưu bình thường");
  if (payload.payerId !== bill.payerId) {
    throw badRequest("Không đổi được người trả quán của hoá đơn đã gửi — xoá và tạo hoá đơn mới");
  }
  await loadPeople(bill.roomId, payload, id);
  const result = splitOrThrow(payload);
  const next = new Map(result.shares.map((s) => [s.userId, s.amount]));

  await prisma.$transaction(async (tx) => {
    await writeContent(tx, id, payload, result.grandTotal);
    const changed: string[] = [];

    for (const share of bill.shares) {
      const amount = next.get(share.userId);
      next.delete(share.userId);
      const line = await reviseShare(tx, bill.payerId, share, amount, partsOf(payload, share.userId), reason, admin.id);
      if (line) {
        changed.push(line.summary);
        await notify(tx, [share.userId], id, `Admin sửa "${payload.title}": ${line.message}. Lý do: ${reason}`);
      }
    }

    // Người mới được thêm vào hoá đơn
    for (const [userId, amount] of next) {
      const status = userId === bill.payerId || amount === 0 ? "CONFIRMED" : "PENDING";
      const created = await tx.billShare.create({
        data: { billId: id, userId, amount, parts: partsOf(payload, userId), paidAmount: status === "CONFIRMED" ? amount : 0, status },
      });
      await logEvent(tx, created.id, { type: "BILL_REVISED", actorId: admin.id, amount, note: `Thêm vào hoá đơn: ${reason}` });
      if (status === "PENDING") {
        await notify(tx, [userId], id, `Admin thêm bạn vào "${payload.title}": bạn cần chuyển ${formatVnd(amount)}. Lý do: ${reason}`);
      }
      changed.push(`+ ${formatVnd(amount)}`);
    }

    await refreshBillStatus(tx, id);
    if (changed.length > 0 && bill.payerId !== admin.id) {
      await notify(tx, [bill.payerId], id, `Admin sửa "${payload.title}" (${changed.length} người đổi số tiền). Lý do: ${reason}`);
    }
  }, TX_OPTIONS);

  await cleanupRideImages(id);
  return getBillDetail(admin, id);
}

/**
 * Cập nhật 1 khoản cũ theo số tiền mới (undefined = người này bị bỏ khỏi hoá đơn).
 * Người bị bỏ mà chưa trả, chưa báo chuyển → xoá khoản. Đã trả / đang báo chuyển → giữ khoản (0đ, không còn tham gia)
 * để người trả quán duyệt rồi hoàn lại, và lịch sử trả tiền vẫn còn.
 */
async function reviseShare(
  tx: Tx,
  payerId: number,
  share: ExistingShare,
  amount: number | undefined,
  parts: number,
  reason: string,
  adminId: number,
) {
  const isPayer = share.userId === payerId;
  const claimed = share.status === "CLAIMED";
  const participant = amount !== undefined;

  if (!participant && share.paidAmount === 0 && !claimed) {
    await tx.billShare.delete({ where: { id: share.id } });
    return { summary: "bỏ", message: "bạn không còn trong hoá đơn này" };
  }

  const newAmount = amount ?? 0;
  if (newAmount === share.amount && participant === share.participant) {
    // Số tiền không đổi (vd hoá đơn chia theo món) nhưng đổi số phần chia đều → chỉ ghi lại, không báo ai
    if (parts !== share.parts) await tx.billShare.update({ where: { id: share.id }, data: { parts } });
    return null;
  }

  const paidAmount = isPayer ? newAmount : share.paidAmount;
  // Đang chờ duyệt: luôn giữ để người trả quán duyệt (duyệt xong mới tính còn nợ / hoàn lại số đã chuyển).
  // Đang mâu thuẫn mà vẫn còn nợ thì giữ; còn lại tính lại từ đầu.
  const keep = claimed || (share.status === "DISPUTED" && newAmount - paidAmount > 0);
  const status: ShareStatus = keep ? share.status : settleStatus(newAmount, paidAmount);
  await tx.billShare.update({ where: { id: share.id }, data: { amount: newAmount, paidAmount, status, participant, parts } });
  await logEvent(tx, share.id, {
    type: "BILL_REVISED",
    actorId: adminId,
    amount: newAmount,
    note: `${formatVnd(share.amount)} → ${formatVnd(newAmount)}: ${reason}`,
  });

  const left = newAmount - paidAmount;
  const tail = claimed
    ? `số bạn đã báo chuyển (${formatVnd(share.claimAmount ?? 0)}) đang chờ duyệt — duyệt xong app tự tính còn nợ hay được hoàn lại`
    : left > 0
      ? `còn cần chuyển ${formatVnd(left)}`
      : left < 0
        ? `bạn được hoàn lại ${formatVnd(-left)}`
        : "đã đủ";
  const head = participant ? `phần của bạn ${formatVnd(share.amount)} → ${formatVnd(newAmount)}` : "bạn không còn trong hoá đơn này";
  return { summary: `${formatVnd(share.amount)} → ${formatVnd(newAmount)}`, message: `${head}, ${tail}` };
}
