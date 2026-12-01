import { removeDiacritics } from "./vietqr";

/** Cách xưng hô hay gặp trên tên Grab — bỏ đi trước khi so ("Mr Dũng" → "dung") */
const HONORIFICS = new Set(["mr", "mrs", "ms", "miss", "anh", "chi", "em", "co", "chu", "bac", "ong", "ba", "a", "c", "e"]);

function tokens(name: string): string[] {
  return removeDiacritics(name)
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function withoutHonorifics(parts: string[]): string[] {
  const rest = parts.filter((t) => !HONORIFICS.has(t));
  return rest.length > 0 ? rest : parts;
}

/** Thẻ "Bạn" trên đơn hàng nhóm Grab = chủ máy chụp đơn (so có dấu: "Bân" là tên người khác) */
export function isGrabSelf(name: string): boolean {
  return name.normalize("NFC").trim().toLowerCase() === "bạn";
}

export interface MatchCandidate {
  id: number;
  fullName: string;
  displayName: string;
}

/**
 * Ghép tên người trên đơn hàng nhóm Grab với thành viên phòng (so họ tên + biệt danh, bỏ dấu).
 * So hai cách: giữ nguyên tên (vì "Anh", "Em"… cũng là tên thật: Tuấn Anh, Vân Anh) và bỏ cách xưng hô
 * ("Mr Dũng" → "Dũng"). Điểm từ cao xuống: trùng hẳn tên gốc > tên gốc chứa trọn nhau > trùng hẳn khi bỏ
 * xưng hô > chứa trọn khi bỏ xưng hô > trùng tên gọi (chữ cuối); cùng mức thì khớp nhiều chữ hơn thắng.
 * Hoà điểm → không ghép (để người dùng chọn).
 */
export function matchMember(grabName: string, members: MatchCandidate[]): number | null {
  const raw = tokens(grabName);
  if (raw.length === 0) return null;
  const stripped = withoutHonorifics(raw);

  const scored = members.map((m) => {
    let score = 0;
    for (const source of [m.fullName, m.displayName]) {
      const candRaw = tokens(source);
      if (candRaw.length === 0) continue;
      const candStripped = withoutHonorifics(candRaw);
      score = Math.max(score, similarity(raw, candRaw, 5, 4), similarity(stripped, candStripped, 3, 2));
      if (candRaw.at(-1) === raw.at(-1) || candStripped.at(-1) === stripped.at(-1)) score = Math.max(score, 1);
    }
    return { id: m.id, score };
  });

  const best = Math.max(0, ...scored.map((s) => s.score));
  if (best === 0) return null;
  const winners = scored.filter((s) => s.score === best);
  return winners.length === 1 ? winners[0].id : null;
}

/**
 * Điểm giống nhau của hai tên đã tách chữ: trùng hẳn / chứa trọn nhau / không giống.
 * Cùng là "chứa trọn" thì khớp nhiều chữ hơn được cộng thêm chút điểm:
 * "Anh Lê" gần "Lê Văn Anh" (2 chữ) hơn người có biệt danh "Anh" (1 chữ).
 */
function similarity(a: string[], b: string[], exact: number, contain: number): number {
  if (a.join(" ") === b.join(" ")) return exact;
  if (containsAll(a, b) || containsAll(b, a)) return contain + Math.min(a.length, b.length) / 100;
  return 0;
}

function containsAll(haystack: string[], needle: string[]): boolean {
  return needle.every((t) => haystack.includes(t));
}
