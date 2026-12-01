import type { IRoom } from "@/client/rooms/rooms.type";
import { drinkKind } from "@/lib/drinkKind";
import { MAX_SEATS, type Seat } from "./TeaTableScene";

/**
 * Ghế quanh bàn trà của một phòng: mình ngồi đầu bàn, ly trước mặt là món hay gọi nhất.
 * Mặc định tối đa 3 bàn (15 ghế); đông hơn thì chừa ghế cuối cho ô "+N" (`extra` = số người không có ghế).
 */
export function roomSeats(room: Pick<IRoom, "members" | "favorites">, meId: number, maxSeats = MAX_SEATS): { seats: Seat[]; extra: number } {
  const favorites = room.favorites as Record<number, string>;
  const ordered = [...room.members].sort((a, b) => Number(b.id === meId) - Number(a.id === meId));
  const shown = ordered.length > maxSeats ? maxSeats - 1 : maxSeats;
  const seats = ordered.slice(0, shown).map((m) => ({
    id: m.id,
    name: m.displayName,
    look: m.avatar,
    drink: favorites[m.id] ? drinkKind(favorites[m.id]) : ("tea" as const),
    isAdmin: m.isAdmin,
    hasBank: m.hasBank,
    isMe: m.id === meId,
  }));
  return { seats, extra: room.members.length - seats.length };
}
