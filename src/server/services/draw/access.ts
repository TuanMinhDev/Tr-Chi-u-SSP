import "server-only";
import type { Prisma, User } from "@prisma/client";
import { badRequest, forbidden, notFound } from "../../http";
import { prisma } from "../../prisma";

export type Db = Prisma.TransactionClient | typeof prisma;

/** Số "không gian khoá" riêng cho bàn bốc thăm (pg_advisory_xact_lock(namespace, roomId)) */
const DRAW_LOCK = 7302;

/**
 * Bắt đầu / bốc / xáo / kết thúc chạy trong transaction có khoá theo phòng,
 * để hai người bấm cùng lúc không bốc trùng lượt, không tạo hai ván.
 */
export function withDrawLock<T>(roomId: number, fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await lockDraw(tx, roomId);
    return fn(tx);
  });
}

/** Khoá bàn bốc của phòng trong transaction đang chạy (vd bỏ người khỏi phòng giữa ván) */
export async function lockDraw(tx: Prisma.TransactionClient, roomId: number) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${DRAW_LOCK}::int4, ${roomId}::int4)`;
}

/** Phòng bốc thăm người xem vào được: thành viên phòng, admin thì phòng nào cũng được */
export async function drawRoom(viewer: User, roomId: number) {
  const room = await prisma.room.findFirst({
    where: { id: roomId, kind: "DRAW", ...(viewer.role === "ADMIN" ? {} : { members: { some: { userId: viewer.id } } }) },
    select: { id: true, name: true, archived: true, approvedAt: true, feeClaimedAt: true, ownerId: true },
  });
  if (!room) throw notFound("Không tìm thấy phòng bốc thăm");
  return room;
}

export type DrawRoom = Awaited<ReturnType<typeof drawRoom>>;

/** Chủ phòng và admin sửa / xoá được mọi lá, kết thúc ván được */
export function canEditDeck(viewer: User, room: DrawRoom): boolean {
  return viewer.role === "ADMIN" || room.ownerId === viewer.id;
}

/** Ai trong phòng cũng thêm lá được (kể cả nhờ AI viết); phòng lưu trữ thì thôi */
export function assertCanAddCards(room: DrawRoom) {
  if (room.archived) throw badRequest("Phòng đã lưu trữ", "ROOM_ARCHIVED");
}

/** Sửa / xoá một lá: người thêm lá đó, hoặc chủ phòng / admin */
export function canEditCard(viewer: User, room: DrawRoom, card: { createdById: number | null }): boolean {
  return canEditDeck(viewer, room) || card.createdById === viewer.id;
}

export function assertCanEditCard(viewer: User, room: DrawRoom, card: { createdById: number | null }) {
  if (!canEditCard(viewer, room, card)) throw forbidden("Chỉ người thêm lá này hoặc chủ phòng mới sửa được");
  if (room.archived) throw badRequest("Phòng đã lưu trữ", "ROOM_ARCHIVED");
}

/** Chơi được: phòng đã mở (đã xác nhận phí) và chưa lưu trữ */
export function assertPlayable(room: DrawRoom) {
  if (room.archived) throw badRequest("Phòng đã lưu trữ, không bốc thăm được", "ROOM_ARCHIVED");
  if (!room.approvedAt) throw badRequest("Phòng đang chờ admin xác nhận phí mở phòng — soạn bộ bài trước nhé", "ROOM_PENDING");
}
