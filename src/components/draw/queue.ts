import type { IDrawGame } from "@/client/draw/draw.type";

/** "còn 2 lượt nữa tới bạn" / "bạn bốc sau Lan" / "bạn đang xem" (không có trong ván) */
export function myQueue(game: IDrawGame, meId: number): string {
  const n = game.order.length;
  const me = game.order.findIndex((p) => p.id === meId);
  const turn = game.order.findIndex((p) => p.id === game.turnUserId);
  if (me < 0 || turn < 0) return "bạn đang xem";
  const k = (me - turn + n) % n;
  if (k === 1) return `bạn bốc sau ${game.order[turn].displayName}`;
  return `còn ${k} lượt nữa tới bạn`;
}
