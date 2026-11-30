import "server-only";
import type { User } from "@prisma/client";
import { dateToIsoDate } from "@/lib/date";
import { formatVnd } from "@/lib/money";
import { badRequest, notFound } from "../http";
import { prisma } from "../prisma";
import { deleteImages, saveUploadedImage } from "./images";
import { notify } from "./notifications";
import { describeLeft, settleShare } from "./shareLedger";

/** Các khoản đang mâu thuẫn (người trả quán báo chưa nhận được) — admin xử lý */
export async function listDisputes() {
  const shares = await prisma.billShare.findMany({
    where: { status: "DISPUTED" },
    include: {
      bill: { include: { payer: { select: { displayName: true } }, room: { select: { name: true } } } },
      user: { select: { displayName: true } },
      events: { where: { type: "REJECT" }, orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { id: "desc" },
  });
  return shares.map((s) => ({
    shareId: s.id,
    billId: s.billId,
    billTitle: s.bill.title,
    billDate: dateToIsoDate(s.bill.billDate),
    roomName: s.bill.room.name,
    debtor: s.user.displayName,
    payer: s.bill.payer.displayName,
    amount: s.amount,
    paidAmount: s.paidAmount,
    reason: s.events[0]?.note ?? null,
    rejectedAt: s.events[0]?.createdAt.toISOString() ?? null,
  }));
}

/**
 * Admin xử lý một khoản (mâu thuẫn, chuyển nhầm, tự duyệt sai…): nhập TỔNG số tiền người trả quán
 * đã thực nhận từ người này + lý do (+ ảnh). Hệ thống tính lại còn nợ / xong / cần hoàn.
 */
export async function resolveShare(admin: User, id: number, input: { paidAmount: number; reason: string; image: File | null }) {
  const share = await prisma.billShare.findUnique({
    where: { id },
    include: { bill: { include: { payer: true } }, user: true },
  });
  if (!share || share.bill.status === "DRAFT") throw notFound("Không tìm thấy khoản cần xử lý");
  if (share.userId === share.bill.payerId) throw badRequest("Đây là phần của người trả quán, không cần xử lý");

  const imagePath = await saveUploadedImage("proofs", input.image);
  try {
    await prisma.$transaction(async (tx) => {
      const { left } = await settleShare(tx, share, input.paidAmount, {
        type: "ADMIN_RESOLVE",
        actorId: admin.id,
        amount: input.paidAmount,
        note: input.reason,
        imagePath,
      });
      await notify(
        tx,
        [share.userId, share.bill.payerId].filter((uid) => uid !== admin.id),
        share.billId,
        `Admin xử lý khoản của ${share.user.displayName} ("${share.bill.title}"): đã nhận ${formatVnd(input.paidAmount)} — ` +
          `${describeLeft(left)}. Lý do: ${input.reason}`,
      );
    });
  } catch (err) {
    await deleteImages([imagePath]);
    throw err;
  }
}
