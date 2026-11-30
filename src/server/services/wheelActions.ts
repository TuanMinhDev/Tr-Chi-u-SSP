import "server-only";
import { randomInt } from "node:crypto";
import type { Prisma, User } from "@prisma/client";
import { sameOpinion, WHEEL_MAX_ENTRIES, WHEEL_MAX_PER_PERSON, WHEEL_SPIN_LOCK_MS } from "@/lib/wheel";
import { badRequest, conflict, forbidden, notFound } from "../http";
import { prisma } from "../prisma";
import type { WheelEntryInput } from "../validators/wheel";
import { currentRound, currentRoundWhere, getWheel, wheelRoom } from "./wheel";

/** Số "không gian khoá" riêng cho vòng quay (pg_advisory_xact_lock(namespace, roomId)) */
const WHEEL_LOCK = 7301;

/**
 * Thêm ý kiến / quay / vòng mới chạy trong transaction có khoá theo phòng,
 * để hai người bấm cùng lúc không tạo hai vòng, không trùng "lần quay thứ mấy".
 */
function withRoomLock<T>(roomId: number, fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${WHEEL_LOCK}::int4, ${roomId}::int4)`;
    return fn(tx);
  });
}

async function usableRoom(viewer: User, roomId: number) {
  const room = await wheelRoom(viewer, roomId);
  if (room.archived) throw badRequest("Phòng đã lưu trữ, không dùng vòng quay được", "ROOM_ARCHIVED");
}

/** Vừa có người quay (vòng còn đang quay trên máy mọi người) thì chặn quay / làm vòng mới */
async function assertNotSpinning(tx: Prisma.TransactionClient, roundId: number) {
  const last = await tx.wheelSpin.findFirst({ where: { roundId }, orderBy: { number: "desc" } });
  if (last && Date.now() - last.createdAt.getTime() < WHEEL_SPIN_LOCK_MS) {
    throw conflict("Vòng đang quay, đợi chút nhé", "WHEEL_BUSY");
  }
  return last;
}

/** Thêm một ý kiến (vòng hôm nay chưa có thì tạo) */
export async function addWheelEntry(viewer: User, roomId: number, { text }: WheelEntryInput) {
  await usableRoom(viewer, roomId);
  await withRoomLock(roomId, async (tx) => {
    const round = (await currentRound(tx, roomId)) ?? (await tx.wheelRound.create({ data: { roomId, createdById: viewer.id } }));
    const entries = await tx.wheelEntry.findMany({ where: { roundId: round.id, removedAt: null }, select: { userId: true, text: true } });
    if (entries.length >= WHEEL_MAX_ENTRIES) throw badRequest(`Vòng đã đủ ${WHEEL_MAX_ENTRIES} ý kiến`, "WHEEL_FULL");
    const mine = entries.filter((e) => e.userId === viewer.id);
    if (mine.length >= WHEEL_MAX_PER_PERSON) {
      throw badRequest(`Mỗi người tối đa ${WHEEL_MAX_PER_PERSON} ý kiến — bỏ bớt ý kiến cũ trước nhé`, "WHEEL_MY_LIMIT");
    }
    if (mine.some((e) => sameOpinion(e.text, text))) throw conflict("Bạn đã thêm ý kiến này rồi", "WHEEL_DUPLICATE");
    await tx.wheelEntry.create({ data: { roundId: round.id, userId: viewer.id, text } });
  });
  return getWheel(viewer, roomId);
}

/** Bỏ ý kiến khỏi vòng: người nhập hoặc admin. Giữ dòng để lịch sử quay vẫn đúng. */
export async function removeWheelEntry(viewer: User, roomId: number, entryId: number) {
  await usableRoom(viewer, roomId);
  const entry = await prisma.wheelEntry.findFirst({ where: { id: entryId, removedAt: null, round: currentRoundWhere(roomId) } });
  if (!entry) throw notFound("Ý kiến này không còn trên vòng");
  if (entry.userId !== viewer.id && viewer.role !== "ADMIN") throw forbidden("Chỉ người nhập (hoặc admin) mới bỏ được ý kiến này");
  await prisma.wheelEntry.update({ where: { id: entry.id }, data: { removedAt: new Date() } });
  return getWheel(viewer, roomId);
}

/** Quay: máy chủ chọn ngẫu nhiên một ý kiến, ghi thành "lần N" của vòng */
export async function spinWheel(viewer: User, roomId: number) {
  await usableRoom(viewer, roomId);
  await withRoomLock(roomId, async (tx) => {
    const round = await currentRound(tx, roomId);
    const entries = round
      ? await tx.wheelEntry.findMany({ where: { roundId: round.id, removedAt: null }, orderBy: { id: "asc" }, select: { id: true } })
      : [];
    if (!round || entries.length < 2) throw badRequest("Cần ít nhất 2 ý kiến mới quay được", "WHEEL_TOO_FEW");
    const last = await assertNotSpinning(tx, round.id);
    await tx.wheelSpin.create({
      data: {
        roundId: round.id,
        number: (last?.number ?? 0) + 1,
        spunById: viewer.id,
        entryId: entries[randomInt(entries.length)].id,
        entryCount: entries.length,
        // Giờ máy chủ (không dùng giờ DB) để so với serverTime trả về trình duyệt
        createdAt: new Date(),
      },
    });
  });
  return getWheel(viewer, roomId);
}

/** Vòng mới: đóng vòng đang dùng (ý kiến xoá khỏi vòng, các lần quay chuyển sang "vòng trước") */
export async function newWheelRound(viewer: User, roomId: number) {
  await usableRoom(viewer, roomId);
  await withRoomLock(roomId, async (tx) => {
    const round = await currentRound(tx, roomId);
    if (!round) return;
    await assertNotSpinning(tx, round.id);
    await tx.wheelRound.update({ where: { id: round.id }, data: { closedAt: new Date() } });
  });
  return getWheel(viewer, roomId);
}
