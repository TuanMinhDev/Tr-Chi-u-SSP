import "server-only";
import { randomInt } from "node:crypto";
import type { Prisma, User } from "@prisma/client";
import { initialTurnOrder, shuffled, turnUserId, waitMs } from "@/lib/draw";
import { badRequest, conflict, forbidden } from "../../http";
import { notify } from "../notifications";
import { assertPlayable, canEditDeck, drawRoom, withDrawLock, type DrawRoom } from "./access";
import { getDrawState, latestGame } from "./state";

/** Ván đang chơi của phòng (đọc trong khoá) — không có thì báo lỗi */
async function activeGame(tx: Prisma.TransactionClient, roomId: number) {
  const game = await latestGame(tx, roomId);
  if (!game || game.endedAt) throw conflict("Chưa có ván nào đang chơi — bấm Bắt đầu nhé", "DRAW_NO_GAME");
  return game;
}

/** Chỉ người đang tới lượt mới bốc / xáo; lá vừa bốc / vừa xáo còn đang hiện thì chờ chút */
async function assertMyTurn(tx: Prisma.TransactionClient, viewer: User, game: Awaited<ReturnType<typeof activeGame>>) {
  const turnId = turnUserId(game.turnOrder, game.drawnCount);
  if (turnId !== viewer.id) {
    const who = turnId ? await tx.user.findUnique({ where: { id: turnId }, select: { displayName: true } }) : null;
    throw forbidden(`Chưa tới lượt bạn — đang chờ ${who?.displayName ?? "người khác"} bốc`);
  }
  if (waitMs(Date.now(), game.lastDrawAt?.getTime() ?? null, game.lastShuffleAt?.getTime() ?? null) > 0) {
    throw conflict("Lá vừa bốc đang hiện cho cả bàn, đợi một chút nhé", "DRAW_BUSY");
  }
}

/** Báo người tới lượt tiếp theo (không báo chính người vừa bấm) */
async function notifyTurn(tx: Prisma.TransactionClient, room: DrawRoom, userId: number | null, exceptId: number) {
  if (userId && userId !== exceptId) await notify(tx, [userId], null, `Tới lượt bạn bốc thăm ở ${room.name}`);
}

/** Bắt đầu ván mới: trộn cả bộ bài, người bấm đi trước rồi tới mọi người theo thứ tự vào phòng */
export async function startDrawGame(viewer: User, roomId: number) {
  const room = await drawRoom(viewer, roomId);
  assertPlayable(room);
  await withDrawLock(roomId, async (tx) => {
    const last = await latestGame(tx, roomId);
    if (last && !last.endedAt) throw conflict("Ván đang chơi chưa xong", "DRAW_IN_PROGRESS");
    const [cards, members] = await Promise.all([
      tx.drawCard.findMany({ where: { roomId }, select: { id: true } }),
      tx.roomMember.findMany({ where: { roomId, user: { active: true } }, orderBy: { joinedAt: "asc" }, select: { userId: true } }),
    ]);
    if (cards.length === 0) throw badRequest("Bộ bài chưa có lá nào — chủ phòng thêm lá trước nhé", "DECK_EMPTY");
    if (members.length === 0) throw badRequest("Phòng chưa có ai để bốc", "ROOM_EMPTY");
    const turnOrder = initialTurnOrder(members.map((m) => m.userId), viewer.id);
    await tx.drawGame.create({
      data: { roomId, startedById: viewer.id, turnOrder, deck: shuffled(cards.map((c) => c.id), randomInt), total: cards.length },
    });
    await notifyTurn(tx, room, turnOrder[0], viewer.id);
  });
  return getDrawState(viewer, roomId);
}

/** Bốc lá trên cùng: ghi lịch sử, lượt tự chuyển sang người kế; hết lá thì xong ván */
export async function drawCard(viewer: User, roomId: number) {
  const room = await drawRoom(viewer, roomId);
  assertPlayable(room);
  await withDrawLock(roomId, async (tx) => {
    const game = await activeGame(tx, roomId);
    await assertMyTurn(tx, viewer, game);
    // Lá đã bị chủ phòng xoá giữa ván thì bỏ qua, lấy lá kế tiếp
    const alive = new Map((await tx.drawCard.findMany({ where: { id: { in: game.deck } }, select: { id: true, content: true, createdById: true } })).map((c) => [c.id, c]));
    const index = game.deck.findIndex((id) => alive.has(id));
    const now = new Date();
    if (index < 0) {
      await tx.drawGame.update({ where: { id: game.id }, data: { deck: [], endedAt: now } });
      throw conflict("Hết lá rồi — ván đã xong", "DRAW_DECK_EMPTY");
    }
    const card = alive.get(game.deck[index])!;
    const rest = game.deck.slice(index + 1);
    const turn = game.drawnCount + 1;
    await tx.drawPick.create({ data: { gameId: game.id, userId: viewer.id, turn, cardId: card.id, content: card.content, authorId: card.createdById, createdAt: now } });
    await tx.drawGame.update({
      where: { id: game.id },
      data: { deck: rest, drawnCount: turn, lastDrawAt: now, endedAt: rest.length === 0 ? now : null },
    });
    if (rest.length > 0) await notifyTurn(tx, room, turnUserId(game.turnOrder, turn), viewer.id);
  });
  return getDrawState(viewer, roomId);
}

/** Xáo lại các lá còn lại (chỉ người đang tới lượt) — mọi máy thấy shuffleCount đổi thì chạy hiệu ứng xáo */
export async function shuffleDeck(viewer: User, roomId: number) {
  const room = await drawRoom(viewer, roomId);
  assertPlayable(room);
  await withDrawLock(roomId, async (tx) => {
    const game = await activeGame(tx, roomId);
    await assertMyTurn(tx, viewer, game);
    await tx.drawGame.update({
      where: { id: game.id },
      data: { deck: shuffled(game.deck, randomInt), shuffleCount: { increment: 1 }, lastShuffleAt: new Date() },
    });
  });
  return getDrawState(viewer, roomId);
}

/** Kết thúc ván sớm: chủ phòng, admin, hoặc người đã bắt đầu ván */
export async function endDrawGame(viewer: User, roomId: number) {
  const room = await drawRoom(viewer, roomId);
  await withDrawLock(roomId, async (tx) => {
    const game = await activeGame(tx, roomId);
    if (!canEditDeck(viewer, room) && game.startedById !== viewer.id) throw forbidden("Chỉ chủ phòng hoặc người bắt đầu ván mới kết thúc được");
    await tx.drawGame.update({ where: { id: game.id }, data: { endedAt: new Date() } });
  });
  return getDrawState(viewer, roomId);
}
