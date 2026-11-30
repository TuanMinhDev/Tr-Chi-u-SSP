import "server-only";
import { randomUUID } from "node:crypto";
import type { User } from "@prisma/client";
import { formatVnd } from "@/lib/money";
import { outstanding } from "@/lib/shareStatus";
import { badRequest, conflict, forbidden, notFound } from "../http";
import type { ClaimMethod } from "../validators/shares";
import { prisma } from "../prisma";
import { deleteImages, prepareImage, saveImage, saveUploadedImage } from "./images";
import { notify, notifyAdmins } from "./notifications";
import { describeLeft, logEvent, settleShare } from "./shareLedger";

async function loadShare(id: number) {
  const share = await prisma.billShare.findUnique({
    where: { id },
    include: { bill: { include: { payer: true } }, user: true },
  });
  if (!share || share.bill.status === "DRAFT") throw notFound("Không tìm thấy khoản cần trả");
  return share;
}

type LoadedShare = Awaited<ReturnType<typeof loadShare>>;

function assertPayerOrAdmin(share: LoadedShare, viewer: User) {
  if (share.bill.payerId !== viewer.id && viewer.role !== "ADMIN") {
    throw forbidden("Chỉ người trả hoá đơn (hoặc admin) mới làm được việc này");
  }
}

const CLAIM_EVENT = { proof: "CLAIM", noProof: "CLAIM_NO_PROOF", cash: "CLAIM_CASH" } as const;
const CLAIM_TEXT = { proof: "đã chuyển khoản", noProof: "đã chuyển khoản (quên chụp bill)", cash: "đã trả tiền mặt" } as const;

/**
 * Người nợ báo đã trả: chuyển khoản kèm ảnh bill, chuyển khoản "quên chụp bill", hoặc tiền mặt (không ảnh).
 * `amount` = số tiền đã trả thật (trả thiếu / thừa thì hệ thống tính lại khi duyệt).
 */
export async function claimShare(viewer: User, id: number, input: { amount: number; method: ClaimMethod; image: File | null }) {
  const share = await loadShare(id);
  if (share.userId !== viewer.id) throw forbidden("Đây không phải khoản của bạn");
  if (share.status === "CLAIMED") throw conflict("Bạn đã báo chuyển rồi, chờ người nhận duyệt nhé");
  if ((share.status !== "PENDING" && share.status !== "DISPUTED") || outstanding(share) <= 0) {
    throw conflict("Khoản này không còn nợ");
  }
  if (input.method === "proof" && !input.image) {
    throw badRequest("Gửi ảnh bill chuyển khoản, hoặc chọn “Tôi quên chụp bill” / “Trả tiền mặt”");
  }

  const imagePath = await saveUploadedImage("proofs", input.method === "proof" ? input.image : null);
  try {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.billShare.updateMany({
        where: { id, status: { in: ["PENDING", "DISPUTED"] } },
        data: { status: "CLAIMED", claimAmount: input.amount, claimedAt: new Date() },
      });
      if (updated.count === 0) throw conflict("Khoản này vừa được cập nhật, tải lại trang nhé");
      await logEvent(tx, id, {
        type: CLAIM_EVENT[input.method],
        actorId: viewer.id,
        amount: input.amount,
        imagePath,
      });
      await notify(
        tx,
        [share.bill.payerId],
        share.billId,
        `${viewer.displayName} báo ${CLAIM_TEXT[input.method]} ${formatVnd(input.amount)} cho "${share.bill.title}"` +
          ` — duyệt trong 2 ngày, quá hạn sẽ tự duyệt`,
      );
    });
  } catch (err) {
    await deleteImages([imagePath]);
    throw err;
  }
}

/**
 * Trả gộp: báo đã trả mọi khoản đang nợ cùng một người trả quán trong một lần (một lần chuyển khoản tổng).
 * Mỗi khoản được báo đúng phần còn nợ; người nhận vẫn duyệt từng hoá đơn như thường.
 */
export async function claimManyShares(viewer: User, ids: number[], input: { method: ClaimMethod; image: File | null }) {
  const shares = await Promise.all(ids.map(loadShare));
  if (shares.some((s) => s.userId !== viewer.id)) throw forbidden("Có khoản không phải của bạn");
  if (new Set(shares.map((s) => s.bill.payerId)).size > 1) throw badRequest("Chỉ trả gộp các khoản nợ cùng một người");
  const claimed = shares.find((s) => s.status === "CLAIMED");
  if (claimed) throw conflict(`Bạn đã báo chuyển cho "${claimed.bill.title}" rồi, chờ người nhận duyệt nhé`);
  const done = shares.find((s) => (s.status !== "PENDING" && s.status !== "DISPUTED") || outstanding(s) <= 0);
  if (done) throw conflict(`"${done.bill.title}" không còn nợ — tải lại trang nhé`);
  if (input.method === "proof" && !input.image) {
    throw badRequest("Gửi ảnh bill chuyển khoản, hoặc chọn “Tôi quên chụp bill” / “Trả tiền mặt”");
  }

  // Mỗi khoản giữ một bản ảnh riêng (xoá hoá đơn này không làm mất ảnh của hoá đơn kia)
  const prepared = input.method === "proof" && input.image ? await prepareImage(input.image) : null;
  const paths = prepared ? await Promise.all(shares.map(() => saveImage("proofs", prepared))) : shares.map(() => null);
  const total = shares.reduce((t, s) => t + outstanding(s), 0);
  // Một mã cho cả lần trả gộp (Lịch sử gom theo mã này); trả 1 khoản thì như trả lẻ
  const batchId = shares.length > 1 ? randomUUID() : null;
  const batchNote = batchId ? `Trả gộp ${shares.length} hoá đơn trong 1 lần · tổng ${formatVnd(total)}` : null;
  try {
    await prisma.$transaction(async (tx) => {
      for (const [i, share] of shares.entries()) {
        const amount = outstanding(share);
        const updated = await tx.billShare.updateMany({
          where: { id: share.id, status: { in: ["PENDING", "DISPUTED"] } },
          data: { status: "CLAIMED", claimAmount: amount, claimedAt: new Date() },
        });
        if (updated.count === 0) throw conflict("Có khoản vừa được cập nhật, tải lại trang nhé");
        await logEvent(tx, share.id, {
          type: CLAIM_EVENT[input.method],
          actorId: viewer.id,
          amount,
          imagePath: paths[i],
          batchId,
          note: batchNote,
        });
      }
      const titles = shares.map((s) => `"${s.bill.title}"`).join(", ");
      await notify(
        tx,
        [shares[0].bill.payerId],
        shares.length === 1 ? shares[0].billId : null,
        `${viewer.displayName} báo ${CLAIM_TEXT[input.method]} ${formatVnd(total)} cho ${shares.length} hoá đơn: ${titles}` +
          ` — duyệt trong 2 ngày, quá hạn sẽ tự duyệt`,
      );
    });
  } catch (err) {
    await deleteImages(paths);
    throw err;
  }
  return { count: shares.length, total };
}

/**
 * Người trả quán duyệt "Đã nhận": cộng số tiền đang báo, hoặc phần còn nợ nếu nhận trực tiếp.
 * `cash`: nhận tiền mặt trực tiếp khi người nợ chưa báo (ghi rõ trong lịch sử).
 */
export async function confirmShare(viewer: User, id: number, cash = false) {
  const share = await loadShare(id);
  assertPayerOrAdmin(share, viewer);
  if (share.userId === share.bill.payerId) throw badRequest("Đây là phần của người trả quán");
  if (!["PENDING", "CLAIMED", "DISPUTED"].includes(share.status)) throw conflict("Khoản này không còn chờ nhận tiền");

  const claimed = share.status === "CLAIMED";
  const received = claimed && share.claimAmount ? share.claimAmount : outstanding(share);
  const directCash = cash && !claimed;
  await prisma.$transaction(async (tx) => {
    const { left } = await settleShare(tx, share, share.paidAmount + received, {
      type: directCash ? "RECEIVE_CASH" : "CONFIRM",
      actorId: viewer.id,
      amount: received,
    });
    await notify(
      tx,
      [share.userId],
      share.billId,
      `${share.bill.payer.displayName} đã nhận ${directCash ? "tiền mặt " : ""}${formatVnd(received)} cho "${share.bill.title}" — ${describeLeft(left)}`,
    );
  });
}

/** Người trả quán báo "Chưa nhận được" → mâu thuẫn: người nợ gửi lại, hoặc admin xử lý */
export async function rejectShare(viewer: User, id: number, reason: string) {
  const share = await loadShare(id);
  assertPayerOrAdmin(share, viewer);
  if (share.status !== "CLAIMED") throw conflict("Khoản này chưa được báo đã chuyển");
  await prisma.$transaction(async (tx) => {
    await tx.billShare.update({ where: { id }, data: { status: "DISPUTED", claimAmount: null } });
    await logEvent(tx, id, { type: "REJECT", actorId: viewer.id, amount: share.claimAmount, note: reason || null });
    const why = reason ? `: ${reason}` : "";
    await notify(
      tx,
      [share.userId],
      share.billId,
      `${share.bill.payer.displayName} chưa nhận được tiền của bạn cho "${share.bill.title}"${why}`,
    );
    await notifyAdmins(
      tx,
      share.billId,
      `Mâu thuẫn: ${share.bill.payer.displayName} chưa nhận được tiền của ${share.user.displayName} ("${share.bill.title}")${why}`,
      viewer.id,
    );
  });
}

/** Người trả quán đã hoàn phần trả thừa (sau khi admin sửa giảm tiền / chuyển nhầm thừa) */
export async function refundShare(viewer: User, id: number) {
  const share = await loadShare(id);
  assertPayerOrAdmin(share, viewer);
  if (share.status !== "REFUND") throw conflict("Khoản này không cần hoàn tiền");
  const refunded = share.paidAmount - share.amount;
  await prisma.$transaction(async (tx) => {
    await settleShare(tx, share, share.amount, { type: "REFUND_SENT", actorId: viewer.id, amount: refunded });
    await notify(
      tx,
      [share.userId],
      share.billId,
      `${share.bill.payer.displayName} đã hoàn lại ${formatVnd(refunded)} cho bạn ("${share.bill.title}")`,
    );
  });
}
