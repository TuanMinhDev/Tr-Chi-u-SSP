/**
 * Phòng bốc thăm — luật dùng chung phía server và trình duyệt.
 * Một ván: bộ bài trộn sẵn, mọi người bốc lần lượt theo thứ tự lượt, hết lá thì xong ván.
 */

export type RoomKind = "BILL" | "DRAW";

export const ROOM_KIND_LABEL: Record<RoomKind, string> = {
  BILL: "Chia tiền hoá đơn",
  DRAW: "Bốc thăm",
};

/** Nội dung một lá tối đa bấy nhiêu ký tự */
export const DRAW_CARD_MAX = 200;
/** Một bộ bài tối đa bấy nhiêu lá */
export const DRAW_DECK_MAX = 200;
/** Mỗi lần thêm (gõ / chép / AI) tối đa bấy nhiêu lá */
export const DRAW_ADD_MAX = 50;
/** AI viết bấy nhiêu lá mỗi lần (người dùng chọn 20) */
export const DRAW_AI_COUNT = 20;
/**
 * Bốc xong thì lá lật ra trên mọi máy; người kế phải chờ chừng này mới bốc tiếp được,
 * để máy nào cũng kịp thấy lá vừa bốc (trình duyệt hỏi lại mỗi DRAW_POLL_MS).
 */
export const DRAW_REVEAL_MS = 4000;
/** Hiệu ứng xáo bài dài chừng này — trong lúc đó chưa bốc được */
export const DRAW_SHUFFLE_MS = 1000;
/** Trình duyệt hỏi máy chủ trạng thái bàn bốc mỗi chừng này */
export const DRAW_POLL_MS = 1500;

/** Bỏ khoảng trắng thừa trong nội dung lá bài */
export function cleanCardText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Khoá để so trùng lá: chữ thường, bỏ dấu câu, gộp khoảng trắng; giữ dấu tiếng Việt ("bạn" khác "bận") */
export function cardKey(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Bỏ phần phạt ở cuối lá ("Hát một bài — không làm được: uống 2 chén" → "Hát một bài") để so trùng theo phần
 * thử thách: hai thử thách khác nhau cùng mức phạt không bị coi là trùng. Bỏ xong còn quá ngắn thì giữ nguyên.
 */
export function withoutPenalty(text: string): string {
  const cut = text.replace(/\s*[—–-]?\s*\(?\s*(nếu\s+)?(không|ko)\s+làm\s+được.*$/iu, "").trim();
  return cut.length >= 3 ? cut : text;
}

/**
 * Hai lá trùng hoặc na ná nhau (so phần thử thách, bỏ phần phạt): cùng khoá, hoặc ≥ 75% số từ giống nhau
 * ("Kể chuyện vui" ~ "Kể một chuyện vui"; "Đổi quà với người bên trái" ≠ "… bên phải").
 */
export function similarCards(a: string, b: string): boolean {
  const ka = cardKey(withoutPenalty(a));
  const kb = cardKey(withoutPenalty(b));
  if (ka === kb) return true;
  const wa = new Set(ka.split(" "));
  const wb = new Set(kb.split(" "));
  let same = 0;
  for (const w of wa) if (wb.has(w)) same++;
  return same / (wa.size + wb.size - same) >= 0.75;
}

/** Lá đầu tiên trong `list` trùng / na ná `text` (không có thì null) */
export function findSimilarCard(text: string, list: Iterable<string>): string | null {
  for (const other of list) if (similarCards(text, other)) return other;
  return null;
}

/**
 * Thứ tự lượt sau khi bỏ `removed` khỏi vòng — giữ nguyên số lá đã bốc (drawnCount) và vòng người còn lại.
 * Người tới lượt vẫn là người đang tới lượt; nếu chính người đó bị bỏ thì là người kế tiếp còn ở lại.
 * Lượt = order[drawnCount % số người] nên xoay mảng để người tới lượt nằm đúng vị trí đó.
 * Trả null khi không còn ai.
 */
export function orderWithout(order: number[], drawnCount: number, removed: number[]): { order: number[]; turnUserId: number } | null {
  const gone = new Set(removed);
  const kept = order.filter((id) => !gone.has(id));
  if (kept.length === 0) return null;
  const n = order.length;
  const current = drawnCount % n;
  let next = kept[0];
  for (let k = 0; k < n; k++) {
    const id = order[(current + k) % n];
    if (!gone.has(id)) {
      next = id;
      break;
    }
  }
  const m = kept.length;
  const shift = (((kept.indexOf(next) - (drawnCount % m)) % m) + m) % m;
  return { order: kept.map((_, k) => kept[(k + shift) % m]), turnUserId: next };
}

/** Người tới lượt khi đã bốc `drawnCount` lá (vòng lại từ đầu khi hết lượt mọi người) */
export function turnUserId(turnOrder: number[], drawnCount: number): number | null {
  if (turnOrder.length === 0) return null;
  return turnOrder[drawnCount % turnOrder.length];
}

/** Trộn Fisher–Yates; `random(n)` trả số nguyên 0…n-1 (truyền vào để test được) */
export function shuffled<T>(items: T[], random: (n: number) => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Thứ tự lượt của ván mới: người bấm "Bắt đầu" đi trước, rồi tới những người còn lại theo thứ tự vào phòng.
 * Người bắt đầu không ở trong phòng (vd admin) thì giữ nguyên thứ tự vào phòng.
 */
export function initialTurnOrder(memberIds: number[], starterId: number): number[] {
  if (!memberIds.includes(starterId)) return [...memberIds];
  return [starterId, ...memberIds.filter((id) => id !== starterId)];
}

/** Còn phải chờ bao lâu (ms) mới bốc / xáo tiếp được — 0 là được ngay */
export function waitMs(now: number, lastDrawAt: number | null, lastShuffleAt: number | null): number {
  const afterDraw = lastDrawAt === null ? 0 : lastDrawAt + DRAW_REVEAL_MS - now;
  const afterShuffle = lastShuffleAt === null ? 0 : lastShuffleAt + DRAW_SHUFFLE_MS - now;
  return Math.max(0, afterDraw, afterShuffle);
}
