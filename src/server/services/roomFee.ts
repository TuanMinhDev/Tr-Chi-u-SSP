import "server-only";
import type { User } from "@prisma/client";
import { ROOM_KIND_LABEL } from "@/lib/draw";
import { formatVnd } from "@/lib/money";
import { teaCups } from "@/lib/teaFee";
import { findBank } from "@/lib/banks";
import { vietQrUrl } from "@/lib/vietqr";
import { badRequest, forbidden, notFound } from "../http";
import { prisma } from "../prisma";
import type { MemberCreateRoomInput, RoomFeeAccountInput } from "../validators/rooms";
import { BANK_REQUIRED_MESSAGE } from "../validators/auth";
import { notify, notifyAdmins } from "./notifications";
import { assertCodeFree } from "./rooms";
import { bankOf } from "./users";

/**
 * Thành viên tự tạo phòng (chia tiền hoặc bốc thăm). Có phí mở phòng (admin đặt) thì phòng ở trạng thái
 * "chờ duyệt": người tạo chuyển khoản theo mã QR, bấm "Tôi đã chuyển", admin xác nhận đã nhận thì phòng mở.
 * Phòng chờ duyệt: người tạo soạn bộ bài được, nhưng chưa ai vào bằng mã được, chưa chơi / chia tiền được.
 */
const FEE_KEY = "room.fee";
const FEE_ACCOUNT_KEY = "room.feeAccount";

/** Phí mở phòng khi admin chưa đặt: 30.000đ một lần ("chưa tới một ly trà sữa"); admin đặt 0 = miễn phí */
export const ROOM_FEE_DEFAULT = 30_000;

/** Tài khoản nhận phí mở phòng khi admin chưa đổi: BIDV của admin (người dùng đưa ngày 01/12/2026) */
const FEE_ACCOUNT_DEFAULT: RoomFeeAccountInput = { bankBin: "970418", accountNo: "5180783890", accountName: "" };

export async function getRoomFee(): Promise<number> {
  const row = await prisma.appSetting.findUnique({ where: { key: FEE_KEY } });
  if (!row) return ROOM_FEE_DEFAULT;
  const fee = Number(row.value);
  return Number.isSafeInteger(fee) && fee > 0 ? fee : 0;
}

export async function setRoomFee(amount: number) {
  await prisma.appSetting.upsert({ where: { key: FEE_KEY }, create: { key: FEE_KEY, value: String(amount) }, update: { value: String(amount) } });
  return { amount, recipient: await feeRecipient() };
}

/** Tài khoản nhận phí mở phòng: admin đổi ở ô "Phí mở phòng", chưa đổi thì dùng tài khoản mặc định */
async function feeRecipient() {
  const row = await prisma.appSetting.findUnique({ where: { key: FEE_ACCOUNT_KEY } });
  let account = FEE_ACCOUNT_DEFAULT;
  try {
    if (row) account = JSON.parse(row.value) as RoomFeeAccountInput;
  } catch {
    // Giá trị hỏng → dùng tài khoản mặc định
  }
  const bank = findBank(account.bankBin);
  if (!bank || !account.accountNo) return null;
  return { bin: bank.bin, shortName: bank.shortName, accountNo: account.accountNo, accountName: account.accountName ?? "" };
}

/** Admin đổi tài khoản nhận phí mở phòng */
export async function setRoomFeeAccount(input: RoomFeeAccountInput) {
  const value = JSON.stringify(input);
  await prisma.appSetting.upsert({ where: { key: FEE_ACCOUNT_KEY }, create: { key: FEE_ACCOUNT_KEY, value }, update: { value } });
  return { amount: await getRoomFee(), recipient: await feeRecipient() };
}

/** Nội dung chuyển khoản phí mở phòng, vd "MOPHONG NOEL2026" */
const feeNote = (joinCode: string | null, roomId: number) => `MOPHONG ${joinCode ?? roomId}`;

/** Phí hiện tại + nơi nhận — để form tạo phòng hiện trước khi bấm tạo */
export async function roomFeeQuote() {
  const [amount, recipient] = await Promise.all([getRoomFee(), feeRecipient()]);
  return { amount, recipient };
}

export async function createRoomAsMember(viewer: User, input: MemberCreateRoomInput) {
  if (viewer.role === "ADMIN") throw badRequest("Admin tạo phòng ở mục Quản trị › Phòng", "ADMIN_USE_ADMIN_FORM");
  if (input.kind === "BILL" && !bankOf(viewer)) {
    throw badRequest(`${BANK_REQUIRED_MESSAGE} — thêm ở Tôi › Sửa hồ sơ trước khi tạo phòng`, "BANK_REQUIRED");
  }
  const label = ROOM_KIND_LABEL[input.kind].toLowerCase();
  const busy = await prisma.roomMember.findFirst({
    where: { userId: viewer.id, room: { archived: false, kind: input.kind } },
    select: { room: { select: { name: true } } },
  });
  if (busy) throw badRequest(`Bạn đang ở ${busy.room.name} — mỗi người chỉ ở một phòng ${label}`, "ALREADY_IN_ROOM");
  await assertCodeFree(input.joinCode);

  const fee = await getRoomFee();
  const room = await prisma.$transaction(async (tx) => {
    const created = await tx.room.create({
      data: {
        name: input.name,
        kind: input.kind,
        joinCode: input.joinCode,
        createdById: viewer.id,
        // Người tự tạo phòng là chủ phòng
        ownerId: viewer.id,
        feeAmount: fee,
        approvedAt: fee > 0 ? null : new Date(),
        members: { create: { userId: viewer.id } },
      },
    });
    if (fee > 0) await notifyAdmins(tx, null, `${viewer.displayName} vừa tạo phòng ${label} "${input.name}" — chờ trả phí ${formatVnd(fee)}`);
    return created;
  });
  return { id: room.id, approved: room.approvedAt !== null };
}

async function pendingRoomOf(viewer: User, roomId: number) {
  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room) throw notFound("Không tìm thấy phòng");
  if (room.createdById !== viewer.id && viewer.role !== "ADMIN") throw forbidden("Chỉ người tạo phòng mới trả phí mở phòng");
  return room;
}

/** Thông tin trả phí của phòng đang chờ duyệt: số tiền, mã QR, nội dung chuyển khoản */
export async function roomFeeInfo(viewer: User, roomId: number) {
  const room = await pendingRoomOf(viewer, roomId);
  const recipient = await feeRecipient();
  const note = feeNote(room.joinCode, room.id);
  return {
    roomId: room.id,
    approved: room.approvedAt !== null,
    amount: room.feeAmount,
    claimed: room.feeClaimedAt !== null,
    note,
    recipient,
    qrUrl: recipient && room.feeAmount > 0 ? vietQrUrl({ ...recipient, amount: room.feeAmount, note }) : null,
  };
}

/** Người tạo bấm "Tôi đã chuyển" phí mở phòng → báo admin */
export async function claimRoomFee(viewer: User, roomId: number) {
  const room = await pendingRoomOf(viewer, roomId);
  if (room.approvedAt) throw badRequest("Phòng đã mở rồi", "ROOM_APPROVED");
  await prisma.$transaction(async (tx) => {
    await tx.room.update({ where: { id: room.id }, data: { feeClaimedAt: new Date() } });
    await notifyAdmins(
      tx,
      null,
      `${viewer.displayName} vừa mời app ${teaCups(room.feeAmount)} (${formatVnd(room.feeAmount)}) để mở phòng "${room.name}" — kiểm tra tài khoản rồi mở phòng ở mục Nhóm nhé`,
    );
  });
  return roomFeeInfo(viewer, roomId);
}

/** Phòng thành viên tạo đang chờ admin xác nhận phí */
export async function listPendingRooms() {
  const rooms = await prisma.room.findMany({
    where: { approvedAt: null, archived: false },
    orderBy: [{ feeClaimedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    select: { id: true, name: true, kind: true, joinCode: true, feeAmount: true, feeClaimedAt: true, createdAt: true, createdBy: { select: { id: true, displayName: true } } },
  });
  return rooms.map((r) => ({ ...r, feeClaimedAt: r.feeClaimedAt?.toISOString() ?? null, createdAt: r.createdAt.toISOString() }));
}

/** Admin xác nhận đã nhận phí (hoặc mở miễn phí) → phòng mở, báo người tạo */
export async function approveRoom(roomId: number) {
  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room) throw notFound("Không tìm thấy phòng");
  if (room.approvedAt) return;
  await prisma.$transaction(async (tx) => {
    await tx.room.update({ where: { id: roomId }, data: { approvedAt: new Date() } });
    // Đã trả phí thì cảm ơn ly trà sữa; admin mở luôn khi chưa trả thì chỉ báo phòng đã mở
    const thanks = room.feeClaimedAt && room.feeAmount > 0 ? `Cảm ơn ${teaCups(room.feeAmount).replace(/^một /, "")} của bạn! ` : "";
    await notify(tx, [room.createdById], null, `${thanks}Phòng "${room.name}" đã mở — gửi mã ${room.joinCode ?? ""} cho mọi người vào nhé`);
  });
}
