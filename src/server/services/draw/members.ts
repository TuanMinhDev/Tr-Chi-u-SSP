import "server-only";
import type { Prisma } from "@prisma/client";
import { orderWithout } from "@/lib/draw";
import { notify } from "../notifications";
import { lockDraw } from "./access";

/**
 * Người rời phòng bốc thăm (chủ phòng mời ra / admin bỏ ra) giữa ván: bỏ họ khỏi thứ tự lượt để ván không kẹt.
 * Lá họ đã bốc vẫn ở lịch sử. Họ đang tới lượt thì báo người kế; không còn ai thì kết thúc ván.
 */
export async function removeFromActiveGame(tx: Prisma.TransactionClient, room: { id: number; name: string }, removed: number[]) {
  if (removed.length === 0) return;
  await lockDraw(tx, room.id);
  const game = await tx.drawGame.findFirst({ where: { roomId: room.id, endedAt: null }, orderBy: { id: "desc" } });
  if (!game || !game.turnOrder.some((id) => removed.includes(id))) return;

  const before = game.turnOrder[game.drawnCount % game.turnOrder.length];
  const after = orderWithout(game.turnOrder, game.drawnCount, removed);
  if (!after) {
    await tx.drawGame.update({ where: { id: game.id }, data: { endedAt: new Date() } });
    return;
  }
  await tx.drawGame.update({ where: { id: game.id }, data: { turnOrder: after.order } });
  if (after.turnUserId !== before) await notify(tx, [after.turnUserId], null, `Tới lượt bạn bốc thăm ở ${room.name}`);
}
