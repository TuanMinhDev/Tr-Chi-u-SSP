import "server-only";
import type { User } from "@prisma/client";
import { badRequest, forbidden, notFound } from "../http";
import { prisma } from "../prisma";
import { removeFromActiveGame } from "./draw/members";
import { notify } from "./notifications";

/**
 * Chủ phòng: mỗi phòng một người (Room.ownerId). Thành viên tự tạo phòng là chủ phòng; phòng admin tạo chờ admin phong.
 * Chủ phòng mời người khác ra khỏi phòng; admin phong ai trong phòng làm chủ phòng (chủ phòng cũ thành thành viên thường).
 */

async function roomOf(roomId: number) {
  const room = await prisma.room.findUnique({ where: { id: roomId }, select: { id: true, name: true, kind: true, ownerId: true } });
  if (!room) throw notFound("Không tìm thấy phòng");
  return room;
}

/** Chủ phòng (hoặc admin) mời một người ra khỏi phòng. Người đó vẫn xem được hoá đơn cũ mình tham gia */
export async function kickMember(viewer: User, roomId: number, userId: number) {
  const room = await roomOf(roomId);
  const isAdmin = viewer.role === "ADMIN";
  if (!isAdmin && room.ownerId !== viewer.id) throw forbidden("Chỉ chủ phòng hoặc admin mới mời người ra khỏi phòng");
  if (userId === viewer.id) throw badRequest("Chủ phòng không tự mời mình ra khỏi phòng được", "KICK_SELF");
  const member = await prisma.roomMember.findUnique({
    where: { roomId_userId: { roomId, userId } },
    select: { user: { select: { displayName: true } } },
  });
  if (!member) throw notFound("Người này không còn ở trong phòng");

  await prisma.$transaction(async (tx) => {
    await tx.roomMember.delete({ where: { roomId_userId: { roomId, userId } } });
    // Admin mời chủ phòng ra → phòng tạm chưa có chủ phòng
    if (room.ownerId === userId) await tx.room.update({ where: { id: roomId }, data: { ownerId: null } });
    if (room.kind === "DRAW") await removeFromActiveGame(tx, room, [userId]);
    await notify(tx, [userId], null, `${isAdmin ? "Admin" : viewer.displayName} đã mời bạn ra khỏi phòng "${room.name}"`);
  });
  return { name: member.user.displayName };
}

/** Admin phong một người đang ở trong phòng làm chủ phòng; báo người mới và chủ phòng cũ */
export async function setRoomOwner(roomId: number, userId: number) {
  const room = await roomOf(roomId);
  const member = await prisma.roomMember.findUnique({
    where: { roomId_userId: { roomId, userId } },
    select: { user: { select: { displayName: true, active: true, role: true } } },
  });
  if (!member || !member.user.active || member.user.role === "ADMIN") throw badRequest("Chỉ phong được người đang ở trong phòng", "NOT_MEMBER");
  if (room.ownerId === userId) return { name: member.user.displayName };

  await prisma.$transaction(async (tx) => {
    await tx.room.update({ where: { id: roomId }, data: { ownerId: userId } });
    const rights = room.kind === "DRAW" ? "mời người ra khỏi phòng và sửa mọi lá bài" : "mời người ra khỏi phòng";
    await notify(tx, [userId], null, `Admin đã phong bạn làm chủ phòng "${room.name}" — giờ bạn ${rights} được`);
    if (room.ownerId) await notify(tx, [room.ownerId], null, `Admin đã phong ${member.user.displayName} làm chủ phòng "${room.name}"`);
  });
  return { name: member.user.displayName };
}
