import "server-only";
import type { Prisma, PrismaClient, User } from "@prisma/client";
import { ROOM_KIND_LABEL } from "@/lib/draw";
import { generateJoinCode, isJoinCodeShape } from "@/lib/joinCode";
import { BANK_REQUIRED_MESSAGE } from "../validators/auth";
import { badRequest, notFound } from "../http";
import { prisma } from "../prisma";
import { notifyAdmins } from "./notifications";
import { bankOf } from "./users";

type Db = PrismaClient | Prisma.TransactionClient;

/** Mã mới chưa phòng nào dùng (cấp cho phòng cũ chưa có mã) */
async function freshCode(db: Db = prisma): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const code = generateJoinCode();
    if (!(await db.room.findUnique({ where: { joinCode: code }, select: { id: true } }))) return code;
  }
  throw new Error("Không tạo được mã phòng");
}

/** Phòng cũ (trước khi có mã) được cấp mã lần đầu mở */
export async function ensureJoinCodes() {
  const missing = await prisma.room.findMany({ where: { joinCode: null }, select: { id: true } });
  for (const { id } of missing) await prisma.room.update({ where: { id }, data: { joinCode: await freshCode() } });
}

async function findByCode(code: string, db: Db = prisma) {
  if (!isJoinCodeShape(code)) return null;
  return db.room.findFirst({
    // Phòng thành viên tự tạo chưa được admin xác nhận phí thì chưa cho ai vào bằng mã
    where: { joinCode: code, archived: false, approvedAt: { not: null } },
    select: { id: true, name: true, kind: true, _count: { select: { members: true } } },
  });
}

/** Xem trước mã lúc đăng ký (chưa đăng nhập): chỉ trả tên phòng + số người */
export async function lookupRoomByCode(code: string) {
  const room = await findByCode(code);
  if (!room) throw notFound("Không thấy phòng nào có mã này");
  return { name: room.name, kind: room.kind, memberCount: room._count.members };
}

/**
 * Thêm người vào phòng bằng mã — dùng lúc đăng ký (trong transaction) và ở màn chờ.
 * Admin không ở phòng nào; mỗi thành viên ở tối đa một phòng mỗi loại (1 chia tiền + 1 bốc thăm).
 */
export async function joinByCode(
  db: Db,
  user: Pick<User, "id" | "displayName" | "role" | "bankBin" | "bankAccountNo" | "bankAccountName">,
  code: string,
) {
  if (user.role === "ADMIN") throw badRequest("Admin quản lý mọi phòng nên không vào phòng nào", "ADMIN_NO_ROOM");
  const room = await findByCode(code, db);
  if (!room) throw badRequest("Mã phòng không đúng — hỏi lại người gửi mã, hoặc bỏ trống để admin thêm bạn", "BAD_ROOM_CODE");
  // Phòng chia tiền: phải có tài khoản nhận tiền để người khác chuyển trả khi mình trả quán
  if (room.kind === "BILL" && !bankOf(user)) throw badRequest(BANK_REQUIRED_MESSAGE, "BANK_REQUIRED");
  const other = await db.roomMember.findFirst({
    where: { userId: user.id, roomId: { not: room.id }, room: { archived: false, kind: room.kind } },
    select: { room: { select: { name: true } } },
  });
  if (other) {
    throw badRequest(
      `Bạn đang ở ${other.room.name} — mỗi người chỉ ở một phòng ${ROOM_KIND_LABEL[room.kind].toLowerCase()}`,
      "ALREADY_IN_ROOM",
    );
  }
  await db.roomMember.upsert({
    where: { roomId_userId: { roomId: room.id, userId: user.id } },
    create: { roomId: room.id, userId: user.id },
    update: {},
  });
  await notifyAdmins(db, null, `${user.displayName} vừa vào ${room.name} bằng mã phòng`, user.id);
  return { roomId: room.id, name: room.name, kind: room.kind };
}

export async function joinRoomByCode(user: User, code: string) {
  return prisma.$transaction((tx) => joinByCode(tx, user, code));
}
