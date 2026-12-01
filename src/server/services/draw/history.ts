import "server-only";
import type { User } from "@prisma/client";
import { prisma } from "../../prisma";
import { lookOf } from "../users";
import { drawRoom } from "./access";

/** Số ván cũ hiện trong danh sách chọn ván */
const GAME_LIST = 10;

/**
 * Lịch sử bốc của một ván (mặc định ván gần nhất): ai bốc lá gì ở lượt nào.
 * Ai trong phòng cũng xem được; trình duyệt hỏi lại định kỳ nên lá mới hiện gần như ngay.
 */
export async function getDrawHistory(viewer: User, roomId: number, gameId?: number) {
  const room = await drawRoom(viewer, roomId);
  const games = await prisma.drawGame.findMany({
    where: { roomId },
    orderBy: { id: "desc" },
    take: GAME_LIST,
    select: { id: true, startedAt: true, endedAt: true, drawnCount: true, total: true, turnOrder: true },
  });
  const game = gameId ? games.find((g) => g.id === gameId) : games[0];
  if (!game) return { room: { id: room.id, name: room.name }, games: [], game: null, picks: [], byPerson: [] };

  const picks = await prisma.drawPick.findMany({
    where: { gameId: game.id },
    orderBy: { turn: "desc" },
    select: { turn: true, content: true, createdAt: true, user: { select: { id: true, displayName: true, gender: true, avatar: true } } },
  });
  // Theo thứ tự lượt; người đã rời phòng giữa ván (không còn trong thứ tự lượt) nhưng đã bốc thì xếp cuối
  const people = [...new Set([...game.turnOrder, ...picks.map((p) => p.user.id).reverse()])];
  const users = await prisma.user.findMany({
    where: { id: { in: people } },
    select: { id: true, displayName: true, gender: true, avatar: true },
  });
  const byId = new Map(users.map((u) => [u.id, u]));
  const toPick = (p: (typeof picks)[number]) => ({
    turn: p.turn,
    content: p.content,
    createdAt: p.createdAt.toISOString(),
    user: { id: p.user.id, displayName: p.user.displayName, avatar: lookOf(p.user) },
  });

  return {
    room: { id: room.id, name: room.name },
    games: games.map((g) => ({
      id: g.id,
      startedAt: g.startedAt.toISOString(),
      endedAt: g.endedAt?.toISOString() ?? null,
      drawn: g.drawnCount,
      total: g.total,
    })),
    game: { id: game.id, drawn: game.drawnCount, total: game.total, ended: game.endedAt !== null },
    /** Theo lượt: mới nhất trước */
    picks: picks.map(toPick),
    /** Theo người: đúng thứ tự lượt, mỗi người các lá đã bốc (mới nhất trước) */
    byPerson: people.map((id) => {
      const u = byId.get(id);
      return {
        user: { id, displayName: u?.displayName ?? "?", avatar: u ? lookOf(u) : null },
        picks: picks.filter((p) => p.user.id === id).map(toPick),
      };
    }),
  };
}
