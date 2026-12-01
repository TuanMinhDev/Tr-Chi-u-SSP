import "server-only";
import type { User } from "@prisma/client";
import { turnUserId, waitMs } from "@/lib/draw";
import { prisma } from "../../prisma";
import { lookOf } from "../users";
import { canEditDeck, drawRoom, type Db } from "./access";

/**
 * Trạng thái bàn bốc thăm — trình duyệt hỏi lại mỗi DRAW_POLL_MS nên giữ truy vấn gọn:
 * thành viên, số lá trong bộ, ván gần nhất (lượt, lá còn lại, lá vừa bốc).
 */
const person = { id: true, displayName: true, gender: true, avatar: true } as const;

export function latestGame(db: Db, roomId: number) {
  return db.drawGame.findFirst({ where: { roomId }, orderBy: { id: "desc" } });
}

export async function getDrawState(viewer: User, roomId: number) {
  const room = await drawRoom(viewer, roomId);
  const [members, cardCount, game] = await Promise.all([
    prisma.roomMember.findMany({
      where: { roomId, user: { active: true } },
      orderBy: { joinedAt: "asc" },
      select: { user: { select: person } },
    }),
    prisma.drawCard.count({ where: { roomId } }),
    latestGame(prisma, roomId),
  ]);
  const people = new Map(members.map(({ user }) => [user.id, { id: user.id, displayName: user.displayName, avatar: lookOf(user) }]));
  if (game) {
    // Người trong thứ tự lượt nhưng đã rời phòng / bị khoá vẫn hiện tên
    const missing = game.turnOrder.filter((id) => !people.has(id));
    const others = missing.length ? await prisma.user.findMany({ where: { id: { in: missing } }, select: person }) : [];
    for (const u of others) people.set(u.id, { id: u.id, displayName: u.displayName, avatar: lookOf(u) });
  }
  const lastPick = game
    ? await prisma.drawPick.findFirst({
        where: { gameId: game.id },
        orderBy: { turn: "desc" },
        select: { turn: true, userId: true, content: true, createdAt: true, author: { select: person } },
      })
    : null;

  const now = Date.now();
  const active = game !== null && game.endedAt === null;
  const turnId = active ? turnUserId(game.turnOrder, game.drawnCount) : null;
  const wait = active ? waitMs(now, game.lastDrawAt?.getTime() ?? null, game.lastShuffleAt?.getTime() ?? null) : 0;
  const playable = !room.archived && room.approvedAt !== null;
  const isMember = members.some((m) => m.user.id === viewer.id);

  return {
    /** Giờ máy chủ — để trình duyệt tính lá vừa bốc / xáo xảy ra bao lâu rồi */
    serverTime: new Date(now).toISOString(),
    room: { id: room.id, name: room.name, approved: room.approvedAt !== null, feeClaimed: room.feeClaimedAt !== null, archived: room.archived, canEdit: canEditDeck(viewer, room), canAdd: !room.archived },
    members: [...members.map((m) => people.get(m.user.id)!)],
    cardCount,
    game: game && {
      id: game.id,
      active,
      /** Người theo thứ tự lượt */
      order: game.turnOrder.map((id) => people.get(id) ?? { id, displayName: "?", avatar: null }),
      total: game.total,
      drawn: game.drawnCount,
      remaining: game.deck.length,
      turnUserId: turnId,
      /** Người bốc sau người đang tới lượt */
      nextUserId: active ? turnUserId(game.turnOrder, game.drawnCount + 1) : null,
      shuffleCount: game.shuffleCount,
      lastShuffleAt: game.lastShuffleAt?.toISOString() ?? null,
      /** Còn bao lâu (ms) mới bốc / xáo tiếp được — lá vừa bốc đang hiện cho cả bàn xem */
      waitMs: wait,
      endedAt: game.endedAt?.toISOString() ?? null,
      lastPick: lastPick && {
        turn: lastPick.turn,
        user: people.get(lastPick.userId) ?? { id: lastPick.userId, displayName: "?", avatar: null },
        content: lastPick.content,
        /** Người đã thêm lá này vào bộ — hiện ở chân lá lật ra trên mọi máy */
        author: lastPick.author && { id: lastPick.author.id, displayName: lastPick.author.displayName, avatar: lookOf(lastPick.author) },
        createdAt: lastPick.createdAt.toISOString(),
      },
    },
    /** Tới lượt mình (có thể còn phải chờ waitMs) */
    myTurn: active && turnId === viewer.id,
    canStart: playable && !active && cardCount > 0 && (isMember || viewer.role === "ADMIN") && members.length > 0,
    canEnd: active && (canEditDeck(viewer, room) || game?.startedById === viewer.id),
  };
}
